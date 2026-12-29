#!/usr/bin/env bash
# What Google Cloud says about TripMaker, read-only, for the growth runs and the brief.
# Runs in .github/workflows/gcp-read.yml with the keyless seo-bot identity; writes
# $OUT/status.md. Also runs each line of tools/gcp/ask.txt that is a read-only gcloud
# command (list/describe), so a run that needs a gcloud answer pushes a line there and
# reads the answer from the gcp-status branch: no PC, no key.
set -u
OUT=${OUT:-gcp-out}; mkdir -p "$OUT"; S="$OUT/status.md"
TOKEN=$(gcloud auth print-access-token)
api(){ curl -s -H "Authorization: Bearer $TOKEN" "$@"; }
now=$(date -u +%Y-%m-%dT%H:%M:%SZ); d30=$(date -u -d '30 days ago' +%Y-%m-%dT00:00:00Z)
{
echo "# Google Cloud: read-only status"; echo
echo "Updated $now (run ${GITHUB_SERVER_URL:-}/${GITHUB_REPOSITORY:-}/actions/runs/${GITHUB_RUN_ID:-local})."; echo
} > "$S"
SEARCH=$(api "https://cloudresourcemanager.googleapis.com/v3/projects:search")
PROJECTS=$(printf '%s' "$SEARCH" | jq -r '.projects[]?.projectId' 2>/dev/null | grep -v '^seo-bot-' || true)
if [ -z "$TOKEN" ] || printf '%s' "$SEARCH" | jq -e '.error' >/dev/null 2>&1; then
  echo "- Google access failed: $(printf '%s' "$SEARCH" | jq -r '.error.status // "no token"' 2>/dev/null). If grant-read.sh was never run in Cloud Shell, that is the one-time step." >> "$S"
elif [ -z "$PROJECTS" ]; then
  echo "- No project shared with the bot yet. One-time step: run tools/gcp/grant-read.sh in Cloud Shell." >> "$S"
else
  for P in $PROJECTS; do
    echo "## $P" >> "$S"
    svc=$(gcloud services list --enabled --project "$P" --format='value(config.name)' 2>/dev/null | grep -E 'maps|places|geocod|routes|direction|distance' | tr '\n' ' ')
    echo "- Maps APIs on: ${svc:-none seen}" >> "$S"
    # Requests per method and response code, last 30 days, summed per day.
    F='metric.type="serviceruntime.googleapis.com/api/request_count" AND resource.type="consumed_api" AND resource.label.service=starts_with("places")'
    api -G "https://monitoring.googleapis.com/v3/projects/$P/timeSeries" \
      --data-urlencode "filter=$F" --data-urlencode "interval.startTime=$d30" --data-urlencode "interval.endTime=$now" \
      --data-urlencode "aggregation.alignmentPeriod=86400s" --data-urlencode "aggregation.perSeriesAligner=ALIGN_SUM" \
      --data-urlencode "aggregation.crossSeriesReducer=REDUCE_SUM" \
      --data-urlencode "aggregation.groupByFields=resource.label.method" --data-urlencode "aggregation.groupByFields=metric.label.response_code" \
      > "$OUT/places-30d.json"
    # Monitoring bills reads to the caller's project; the bot's own project has no billing,
    # so on that refusal ask again with the Maps project (which has billing) as the quota project.
    if jq -e '.error.message|test("billing")' "$OUT/places-30d.json" >/dev/null 2>&1; then
      api -H "x-goog-user-project: $P" -G "https://monitoring.googleapis.com/v3/projects/$P/timeSeries" \
        --data-urlencode "filter=$F" --data-urlencode "interval.startTime=$d30" --data-urlencode "interval.endTime=$now" \
        --data-urlencode "aggregation.alignmentPeriod=86400s" --data-urlencode "aggregation.perSeriesAligner=ALIGN_SUM" \
        --data-urlencode "aggregation.crossSeriesReducer=REDUCE_SUM" \
        --data-urlencode "aggregation.groupByFields=resource.label.method" --data-urlencode "aggregation.groupByFields=metric.label.response_code" \
        > "$OUT/places-30d.json"
    fi
    if jq -e '.error' "$OUT/places-30d.json" >/dev/null; then
      echo "- Places requests: not readable ($(jq -r '.error.status' "$OUT/places-30d.json")): $(jq -r '.error.message' "$OUT/places-30d.json" | sed -E 's#https?://[^ ]*#<link>#g; s/[0-9]{8,}/<number>/g' | head -c 300)" >> "$S"
    else
      echo "- Places requests, last 30 days (method, HTTP code: total; last 7 days; yesterday):" >> "$S"
      jq -r --arg d7 "$(date -u -d '7 days ago' +%Y-%m-%d)" --arg d1 "$(date -u -d '1 day ago' +%Y-%m-%d)" '
        .timeSeries[]? | {m:(.resource.labels.method|sub("^google\\.maps\\.places\\.v1\\.Places\\.";"")), c:.metric.labels.response_code,
          p:[.points[] | {d:.interval.endTime[0:10], v:(.value.int64Value|tonumber)}]} |
        "  - \(.m), \(.c): \([.p[].v]|add); \([.p[]|select(.d>$d7).v]|add // 0); \([.p[]|select(.d>=$d1).v]|add // 0)"' "$OUT/places-30d.json" | sort >> "$S"
      jq -e '[.timeSeries[]? | select(.metric.labels.response_code=="429")] | length > 0' "$OUT/places-30d.json" >/dev/null \
        && echo "- Warning: Google refused some calls with 429 (quota) in the last 30 days." >> "$S"
    fi
    # The per-day ceilings set in the console, held against the copy the site works by
    # (CONSOLE_DAILY_QUOTA in lib/google-skus.js). SearchNearby stood at 0 there for two
    # months while the copy said 30, and the in-trip screen never had a Google answer.
    # Google leaves a zero out of its answer, so a missing effectiveLimit is 0.
    api -H "x-goog-user-project: $P" "https://serviceusage.googleapis.com/v1beta1/projects/$P/services/places.googleapis.com/consumerQuotaMetrics?view=FULL&pageSize=200" > "$OUT/quota.json"
    if ! jq -e '.metrics' "$OUT/quota.json" >/dev/null 2>&1; then
      echo "- Daily ceilings: not readable ($(jq -r '.error.status // "no answer"' "$OUT/quota.json" 2>/dev/null))" >> "$S"
    else
      for m in GetPlace SearchText SearchNearby AutocompletePlaces GetPhotoMedia; do
        got=$(jq -r --arg m "places.googleapis.com/${m}Request" '
          [.metrics[] | select(.metric==$m) | .consumerQuotaLimits[] | {u:.unit, v:([.quotaBuckets[] | (.effectiveLimit // "0") | tonumber] | min)}]
          | if length == 0 then "?" else map("\(.u|sub("1/";"")|gsub("/\\{project\\}";"")|sub("/\\{user\\}";" per user")) \(.v)") | join(", ") end' "$OUT/quota.json")
        day=$(jq -r --arg m "places.googleapis.com/${m}Request" '[.metrics[] | select(.metric==$m) | .consumerQuotaLimits[] | select(.unit=="1/d/{project}") | .quotaBuckets[] | (.effectiveLimit // "0")][0] // "?"' "$OUT/quota.json")
        ours=$(node -p "require('./lib/google-skus').CONSOLE_DAILY_QUOTA.$m" 2>/dev/null || echo '?')
        echo "- Ceilings, $m: $got (the site's copy: $ours a day)" >> "$S"
        [ "$day" = "$ours" ] || echo "- Warning: $m is $day a day in the console and $ours in lib/google-skus.js." >> "$S"
      done
    fi
    # This billing month so far, every Maps service and not only Places: what Google served
    # (2xx, the billable ones) on its own calendar, midnight Pacific on the 1st, which is
    # when the free usage opens again (lib/google-skus.js). The number to hold against the
    # free caps: 5,000 text searches, 1,000 photos; GetPlace is three SKUs in one method.
    m0=$(date -u -d "TZ=\"America/Los_Angeles\" $(TZ=America/Los_Angeles date +%Y-%m-01) 00:00" +%Y-%m-%dT%H:%M:%SZ)
    secs=$(( $(date -u -d "$now" +%s) - $(date -u -d "$m0" +%s) )); [ "$secs" -lt 60 ] && secs=60
    api -H "x-goog-user-project: $P" -G "https://monitoring.googleapis.com/v3/projects/$P/timeSeries" \
      --data-urlencode 'filter=metric.type="serviceruntime.googleapis.com/api/request_count" AND resource.type="consumed_api"' \
      --data-urlencode "interval.startTime=$m0" --data-urlencode "interval.endTime=$now" \
      --data-urlencode "aggregation.alignmentPeriod=${secs}s" --data-urlencode "aggregation.perSeriesAligner=ALIGN_SUM" \
      --data-urlencode "aggregation.crossSeriesReducer=REDUCE_SUM" \
      --data-urlencode "aggregation.groupByFields=resource.label.service" --data-urlencode "aggregation.groupByFields=resource.label.method" \
      --data-urlencode "aggregation.groupByFields=metric.label.response_code_class" > "$OUT/month.json"
    if jq -e '.error' "$OUT/month.json" >/dev/null; then
      echo "- Month so far: not readable ($(jq -r '.error.status' "$OUT/month.json"))" >> "$S"
    else
      echo "- Billing month so far, since $m0 (service, method: served 2xx; everything else):" >> "$S"
      jq -r '[.timeSeries[]? | select(.resource.labels.service|test("maps|places|geocod|routes|direction|distance|roads|elevation|timezone|geolocation|addressvalidation"))
          | {k:(.resource.labels.service + ", " + (.resource.labels.method|sub("^google\\.maps\\.places\\.v1\\.Places\\.";""))), ok:(.metric.labels.response_code_class=="2xx"),
             v:([.points[].value.int64Value|tonumber]|add)}]
        | group_by(.k)[] | "  - \(.[0].k): \([.[]|select(.ok).v]|add // 0); \([.[]|select(.ok|not).v]|add // 0)"' "$OUT/month.json" >> "$S"
    fi
    echo >> "$S"
  done
fi
# Ad-hoc read-only gcloud questions.
if grep -qv -E '^\s*(#|$)' tools/gcp/ask.txt 2>/dev/null; then
  echo "## Answers to tools/gcp/ask.txt" >> "$S"
  while IFS= read -r line; do
    case "$line" in ''|'#'*) continue;; esac
    if printf '%s' "$line" | grep -Eq '^gcloud ((alpha|beta) )?(services|monitoring)( [a-z0-9._-]+)* (list|describe)( |$)[^;&|`$<>]*$'; then
      for P in ${PROJECTS:-none}; do
        cmd=${line//\{P\}/$P}
        echo; echo '```'; echo "\$ $cmd"; timeout 60 bash -c "$cmd" 2>&1 | head -200; echo '```'
        [ "$cmd" = "$line" ] && break
      done
    else
      echo; echo "- skipped (only 'gcloud services|monitoring ... list|describe' lines run): $line"
    fi
  done < tools/gcp/ask.txt >> "$S"
fi
# This repo is public: never publish project ids or account e-mails.
for P in $PROJECTS; do sed -i "s/$P/project-$(printf '%s' "$P" | sha1sum | cut -c1-6)/g" "$S"; done
sed -i -E 's/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/<email>/g' "$S"
rm -f "$OUT"/*.json
cat "$S"

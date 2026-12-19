# Google Cloud: read-only status

Updated 2026-12-19T10:20:18Z (run https://github.com/ofir6868/tripi/actions/runs/50475536403).

## project-723ec8
- Maps APIs on: directions-backend.googleapis.com distance-matrix-backend.googleapis.com geocoding-backend.googleapis.com maps-android-backend.googleapis.com maps-backend.googleapis.com maps-embed-backend.googleapis.com maps-ios-backend.googleapis.com mapsandroid.googleapis.com mapsios.googleapis.com mapsplatformdatasets.googleapis.com mapstools.googleapis.com places-backend.googleapis.com places.googleapis.com routes.googleapis.com static-maps-backend.googleapis.com 
- Places requests, last 30 days (method, HTTP code: total; last 7 days; yesterday):
  - AutocompletePlaces, 200: 25; 25; 0
  - GetPhotoMedia, 200: 751; 249; 72
  - GetPhotoMedia, 429: 223; 197; 14
  - GetPlace, 200: 1863; 637; 139
  - GetPlace, 429: 221; 136; 0
  - SearchText, 200: 2594; 1046; 235
  - SearchText, 429: 1801; 1577; 7
  - SearchText, 503: 1; 0; 0
- Warning: Google refused some calls with 429 (quota) in the last 30 days.

## Answers to tools/gcp/ask.txt

```
$ gcloud alpha services quota list --service=places.googleapis.com --consumer=projects/project-723ec8 --filter=metric~SearchText --format=yaml
You do not currently have this command group installed.  Using it 
requires the installation of components: [alpha]


Your current Google Cloud CLI version is: 595.0.0
Installing components from version: 595.0.0

┌──────────────────────────────────────────────┐
│     These components will be installed.      │
├───────────────────────┬────────────┬─────────┤
│          Name         │  Version   │   Size  │
├───────────────────────┼────────────┼─────────┤
│ gcloud Alpha Commands │ 2026.12.04 │ < 1 MiB │
└───────────────────────┴────────────┴─────────┘

For the latest full release notes, please visit:
  https://cloud.google.com/sdk/release_notes

Performing in place update...

╔════════════════════════════════════════════════════════════╗
╠═ Downloading: gcloud Alpha Commands                       ═╣
╚════════════════════════════════════════════════════════════╝
╔════════════════════════════════════════════════════════════╗
╠═ Installing: gcloud Alpha Commands                        ═╣
╚════════════════════════════════════════════════════════════╝

Performing post processing steps...
.......................................................done.

Update done!

Restarting command:
  $ gcloud alpha services quota list --service=places.googleapis.com --consumer=projects/project-723ec8 --filter=metric~SearchText --format=yaml

---
consumerQuotaLimits:
- metric: places.googleapis.com/SearchTextRequest
  quotaBuckets:
  - consumerOverride:
      name: projects/247999016666/services/places.googleapis.com/consumerQuotaMetrics/places.googleapis.com%2FSearchTextRequest/limits/%2Fmin%2Fproject%2Fuser/consumerOverrides/Cg1RdW90YU92ZXJyaWRl
      overrideValue: '60'
    defaultLimit: '9223372036854775807'
    effectiveLimit: '60'
  unit: 1/min/{project}/{user}
- metric: places.googleapis.com/SearchTextRequest
  quotaBuckets:
  - consumerOverride:
      name: projects/247999016666/services/places.googleapis.com/consumerQuotaMetrics/places.googleapis.com%2FSearchTextRequest/limits/%2Fd%2Fproject/consumerOverrides/Cg1RdW90YU92ZXJyaWRl
      overrideValue: '150'
    defaultLimit: '75000'
    effectiveLimit: '150'
  unit: 1/d/{project}
- metric: places.googleapis.com/SearchTextRequest
  quotaBuckets:
  - consumerOverride:
      name: projects/247999016666/services/places.googleapis.com/consumerQuotaMetrics/places.googleapis.com%2FSearchTextRequest/limits/%2Fmin%2Fproject/consumerOverrides/Cg1RdW90YU92ZXJyaWRl
      overrideValue: '60'
    defaultLimit: '600'
    effectiveLimit: '60'
  unit: 1/min/{project}
displayName: SearchTextRequest
metric: places.googleapis.com/SearchTextRequest
unit: '1'
```

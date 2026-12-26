# Google Cloud: read-only status

Updated 2026-12-26T15:57:18Z (run https://github.com/ofir6868/tripi/actions/runs/51971546357).

## project-723ec8
- Maps APIs on: directions-backend.googleapis.com distance-matrix-backend.googleapis.com geocoding-backend.googleapis.com maps-android-backend.googleapis.com maps-backend.googleapis.com maps-embed-backend.googleapis.com maps-ios-backend.googleapis.com mapsandroid.googleapis.com mapsios.googleapis.com mapsplatformdatasets.googleapis.com mapstools.googleapis.com places-backend.googleapis.com places.googleapis.com routes.googleapis.com static-maps-backend.googleapis.com 
- Places requests, last 30 days (method, HTTP code: total; last 7 days; yesterday):
  - AutocompletePlaces, 200: 25; 0; 0
  - GetPhotoMedia, 200: 894; 222; 44
  - GetPhotoMedia, 429: 262; 44; 12
  - GetPlace, 200: 2147; 473; 102
  - GetPlace, 429: 223; 2; 0
  - SearchNearby, 429: 2; 2; 1
  - SearchText, 200: 3392; 968; 279
  - SearchText, 429: 2024; 223; 0
  - SearchText, 503: 1; 0; 0
- Warning: Google refused some calls with 429 (quota) in the last 30 days.
- Billing month so far, since 2026-12-01T08:00:00Z (service, method: served 2xx; everything else):
  - places.googleapis.com, AutocompletePlaces: 25; 0
  - places.googleapis.com, GetPhotoMedia: 752; 253
  - places.googleapis.com, GetPlace: 1735; 223
  - places.googleapis.com, SearchNearby: 0; 2
  - places.googleapis.com, SearchText: 2886; 2025

## Answers to tools/gcp/ask.txt

```
$ gcloud alpha services quota list --service=places.googleapis.com --consumer=projects/project-723ec8 --filter=metric~GetPlaceRequest --format=yaml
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
.....................................done.

Update done!

Restarting command:
  $ gcloud alpha services quota list --service=places.googleapis.com --consumer=projects/project-723ec8 --filter=metric~GetPlaceRequest --format=yaml

---
consumerQuotaLimits:
- metric: places.googleapis.com/GetPlaceRequest
  quotaBuckets:
  - consumerOverride:
      name: projects/247999016666/services/places.googleapis.com/consumerQuotaMetrics/places.googleapis.com%2FGetPlaceRequest/limits/%2Fmin%2Fproject%2Fuser/consumerOverrides/Cg1RdW90YU92ZXJyaWRl
      overrideValue: '60'
    defaultLimit: '9223372036854775807'
    effectiveLimit: '60'
  unit: 1/min/{project}/{user}
- metric: places.googleapis.com/GetPlaceRequest
  quotaBuckets:
  - consumerOverride:
      name: projects/247999016666/services/places.googleapis.com/consumerQuotaMetrics/places.googleapis.com%2FGetPlaceRequest/limits/%2Fd%2Fproject/consumerOverrides/Cg1RdW90YU92ZXJyaWRl
      overrideValue: '100'
    defaultLimit: '125000'
    effectiveLimit: '100'
  unit: 1/d/{project}
- metric: places.googleapis.com/GetPlaceRequest
  quotaBuckets:
  - consumerOverride:
      name: projects/247999016666/services/places.googleapis.com/consumerQuotaMetrics/places.googleapis.com%2FGetPlaceRequest/limits/%2Fmin%2Fproject/consumerOverrides/Cg1RdW90YU92ZXJyaWRl
      overrideValue: '60'
    defaultLimit: '600'
    effectiveLimit: '60'
  unit: 1/min/{project}
displayName: GetPlaceRequest
metric: places.googleapis.com/GetPlaceRequest
unit: '1'
```

```
$ gcloud alpha services quota list --service=places.googleapis.com --consumer=projects/project-723ec8 --filter=metric~GetPhotoMediaRequest --format=yaml
---
consumerQuotaLimits:
- metric: places.googleapis.com/GetPhotoMediaRequest
  quotaBuckets:
  - consumerOverride:
      name: projects/247999016666/services/places.googleapis.com/consumerQuotaMetrics/places.googleapis.com%2FGetPhotoMediaRequest/limits/%2Fmin%2Fproject%2Fuser/consumerOverrides/Cg1RdW90YU92ZXJyaWRl
      overrideValue: '50'
    defaultLimit: '9223372036854775807'
    effectiveLimit: '50'
  unit: 1/min/{project}/{user}
- metric: places.googleapis.com/GetPhotoMediaRequest
  quotaBuckets:
  - consumerOverride:
      name: projects/247999016666/services/places.googleapis.com/consumerQuotaMetrics/places.googleapis.com%2FGetPhotoMediaRequest/limits/%2Fmin%2Fproject/consumerOverrides/Cg1RdW90YU92ZXJyaWRl
      overrideValue: '50'
    defaultLimit: '600'
    effectiveLimit: '50'
  unit: 1/min/{project}
- metric: places.googleapis.com/GetPhotoMediaRequest
  quotaBuckets:
  - consumerOverride:
      name: projects/247999016666/services/places.googleapis.com/consumerQuotaMetrics/places.googleapis.com%2FGetPhotoMediaRequest/limits/%2Fd%2Fproject/consumerOverrides/Cg1RdW90YU92ZXJyaWRl
      overrideValue: '30'
    defaultLimit: '175000'
    effectiveLimit: '30'
  unit: 1/d/{project}
displayName: GetPhotoMediaRequest
metric: places.googleapis.com/GetPhotoMediaRequest
unit: '1'
```

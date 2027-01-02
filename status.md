# Google Cloud: read-only status

Updated 2027-01-02T11:46:42Z (run https://github.com/ofir6868/tripi/actions/runs/53292859086).

## project-723ec8
- Maps APIs on: directions-backend.googleapis.com distance-matrix-backend.googleapis.com geocoding-backend.googleapis.com maps-android-backend.googleapis.com maps-backend.googleapis.com maps-embed-backend.googleapis.com maps-ios-backend.googleapis.com mapsandroid.googleapis.com mapsios.googleapis.com mapsplatformdatasets.googleapis.com mapstools.googleapis.com places-backend.googleapis.com places.googleapis.com routes.googleapis.com static-maps-backend.googleapis.com 
- Places requests, last 30 days (method, HTTP code: total; last 7 days; yesterday):
  - AutocompletePlaces, 200: 25; 0; 0
  - GetPhotoMedia, 200: 899; 174; 27
  - GetPhotoMedia, 429: 274; 21; 1
  - GetPlace, 200: 2118; 423; 67
  - GetPlace, 429: 200; 10; 0
  - SearchNearby, 429: 14; 12; 0
  - SearchText, 200: 3571; 745; 142
  - SearchText, 429: 2210; 255; 1
  - SearchText, 503: 1; 0; 0
- Warning: Google refused some calls with 429 (quota) in the last 30 days.
- Ceilings, GetPlace: min per user 60, d 100, min 60 (the site's copy: 100 a day)
- Ceilings, SearchText: min per user 60, d 150, min 60 (the site's copy: 150 a day)
- Ceilings, SearchNearby: min per user 0, d 0, min 0 (the site's copy: 0 a day)
- Ceilings, AutocompletePlaces: min per user 100, min 100, d 300 (the site's copy: 300 a day)
- Ceilings, GetPhotoMedia: min per user 50, min 50, d 30 (the site's copy: 30 a day)
- Billing month so far, since 2027-01-01T08:00:00Z (service, method: served 2xx; everything else):
  - places.googleapis.com, GetPhotoMedia: 26; 0
  - places.googleapis.com, GetPlace: 46; 0
  - places.googleapis.com, SearchText: 116; 0


# Information & assets to confirm before publication

Nothing below was invented. Each item is editable in the dashboard; until confirmed, the site shows neutral wording or a labelled placeholder.

| Item | Current state | Where to edit |
|---|---|---|
| Room prices (Single 4 500 DA, Double 7 000 DA) | historical, shown as *indicative* | Chambres → room → "Prix vérifié" |
| Breakfast included? | historical claim, flagged "à confirmer" | Chambres → room / Contenu → Services affichés |
| Lunch / dinner prices (1 500 DA) | historical, indicative | Restaurant → Informations du restaurant |
| Phone 023 14 46 40 | historical. The old concept file also lists **+213 28 50 66 50** — confirm which is current | Paramètres → Hôtel → "Coordonnées vérifiées" |
| E-mail elsahelhotel@gmail.com | to verify | Paramètres → Hôtel |
| WhatsApp number | missing (button hidden until set) | Paramètres → Hôtel |
| Number of rooms, room types, sizes, beds, amenities | missing (no amenities shown) | Chambres |
| Restaurant menu, opening hours | missing (no dishes invented) | Restaurant |
| Facilities (Wi-Fi, parking, A/C…) | none published until verified | Contenu → Services affichés |
| History / About text, classification, awards | placeholder text | Contenu → À propos |
| Reception / check-in & check-out hours | missing | Paramètres → Hôtel → Informations pratiques |
| Social links | missing (hidden) | Contenu → Réseaux sociaux |
| Photographs (exterior, reception, rooms, restaurant, food, facilities) | none — labelled placeholders | Galerie, Chambres → photos |
| 360° panoramas / 3D models (.glb) | none — tabs hidden | Chambres → photos (type "panorama") / model URL |
| Notification recipients, SMTP account | to configure | Paramètres → Notifications, env vars |
| Final domain | unknown | `NEXT_PUBLIC_SITE_URL` |

**About the 13 photos in the old concept file:** it states they come from Google Maps. They are *not* used on the site. `npm run photos:extract-legacy` extracts them for review; publish only photos the hotel owns or has a licence for.

**Recommended shoot:** façade day + blue hour, reception, each room type (wide + details), bathroom, restaurant room, 6–10 dishes, any terrace/garden. For 360°: an equirectangular 2:1 photo per room type (any 360 camera, ≥ 6000×3000).

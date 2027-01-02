# Credits and sources

## Original synthesized sounds

All sounds except the ones listed under "CC0 recordings used" are original synthesis by Audio Engineer for Luke Crockett, made with `src/generate_samples.py` and `src/generate_full_set.py` (numpy/scipy) and encoded with ffmpeg. No attribution is required.

The five approved A samples (build-dwelling, power-leech-offered, advance-on-cult, invalid-action, your-turn-alert) are copied unchanged into `sounds/`.

## CC0 recordings used

Licenses were re-checked on Jan 1, 2027 before downloading. Raw downloads are kept in `sources/`.

| Used in | File | Title | Author | Source page | Download URL | License | Changes made |
|---|---|---|---|---|---|---|---|
| transform, cult-spade, power-action-spade | `sources/oga-shovel-sound/shovel.ogg` (identical copy: `shovel_0.ogg`) | Shovel Sound | themightyglider | https://opengameart.org/content/shovel-sound | https://opengameart.org/sites/default/files/shovel.ogg | CC0 | Converted to mono 48 kHz; split into its two scoops; trimmed silence; high-pass 120 Hz, low-pass 7.5 kHz; fades; layered with a soft synthesized wood knock and light reverb; loudness normalized. cult-spade uses only the first scoop, quieter, with a kalimba note. |
| income, power-action-coins | `sources/oga-80-cc0-rpg-sfx/item_coins_02.ogg` | 80 CC0 RPG SFX (item_coins_02) | rubberduck | https://opengameart.org/content/80-cc0-rpg-sfx | https://opengameart.org/sites/default/files/80-CC0-RPG-SFX_0.zip | CC0 | Converted to mono 48 kHz; trimmed silence; high-pass 900 Hz, low-pass 11 kHz; fades; gentle compression; layered with a token tick and soft wood knock (income) or a power whoosh (power-action-coins); light reverb; loudness normalized. |
| choose-bonus, pass | `sources/kenney-casino-audio/Audio/card-place-2.ogg` | Casino Audio 1.1 (card-place-2) | Kenney (Kenney Vleugels) | https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips (mirror of https://kenney.nl/assets/casino-audio) | https://opengameart.org/sites/default/files/kenney_casino-audio.zip | CC0 (page and included License.txt) | Converted to mono 48 kHz; trimmed to the placement; high-pass 200 Hz, low-pass 9 kHz; fades; compression (choose-bonus); layered with a synthesized slide (choose-bonus) or slide plus low marimba note (pass); light reverb; loudness normalized. |

Notes:
- Freesound downloads require login (the download URL returned the Freesound login page), so the Freesound candidates from step 1 were not used. CC0 OpenGameArt and Kenney files were used instead.
- Kenney's own download link is set by page script, so the Casino Audio pack was taken from Kenney's CC0 upload on OpenGameArt.
- CC0 does not require credit, but crediting themightyglider, rubberduck and Kenney is appreciated.

## Other downloaded packs (not used in the final sounds)

| Pack | Author | License | URL |
|---|---|---|---|
| 100 CC0 SFX | rubberduck | CC0 | https://opengameart.org/content/100-cc0-sfx |
| 100 CC0 metal and wood SFX | rubberduck | CC0 | https://opengameart.org/content/100-cc0-metal-and-wood-sfx |
| RPG Sound Pack | artisticdude | CC0 | https://opengameart.org/content/rpg-sound-pack |
| Playing Card Sounds | BMacZero | CC0 | https://opengameart.org/content/playing-card-sounds |

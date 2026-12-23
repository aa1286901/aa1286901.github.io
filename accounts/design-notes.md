# WorkLine interface redesign
The live application keeps its existing routes and roles. The shared visual layer is
`assets/css/design.css`, loaded last. Use WorkLine red, neutral surfaces, subtle dividers,
consistent title and value typography, and existing product imagery. The desktop dashboard
uses two columns of sections. Within each section, the existing mobile tile counts remain.

Interaction guidance consulted in 21ar/open-ui:
- [Linear metadata picker (1379141033)](https://github.com/21ar/open-ui/blob/main/guides/references/1379141033/DESIGN.md): anchored form state and contextual selection.
- [Things 3 creation (1926076783)](https://github.com/21ar/open-ui/blob/main/guides/references/1926076783/DESIGN.md): clear create affordance and focused form.
The guides' descriptions and sampled observations informed the design. No third-party
screenshots, icons, source code, or video were bundled. Existing WorkLine gestures are retained;
office records have an explicit action control, and section searches retain filter state when
returning. Reduced motion is respected. Role access and accounting logic are unchanged.

Run accounts/build.py, accounts/check.cjs, accounts/test.sh and accounts/screen.py through CI.

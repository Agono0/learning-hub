# Vendored component notices

Every component in `index.json` was copied into this tree from the library that publishes it, and
each library keeps its own licence. This file carries each library's notice and licence text so the
notice travels with the copy. `npm run check:vendored` fails when a fragment names a library that has
no section here, so a lane that vendors a new library cannot land without one.

Three things this file records, because they are what a copy-paste library turns on:

- The copy is used as part of this application. It is never repackaged, sold, or offered as a
  component library of its own. React Bits and Aceternity both allow use inside a product and both
  forbid redistributing the components as components.
- Byte identity is recorded in the manifest, not in a header comment. A comment would break the hash
  that proves it, so the hash in `index.json` is the record.
- An adaptation says what changed in the row's `adaptedWhy`, and the licence below still applies to
  it. React Bits names ported versions explicitly.

## React Bits

| Component | In this tree | Source |
| --- | --- | --- |
| Magnet | `apps/web/src/components/reactbits/Magnet/Magnet.tsx` | https://raw.githubusercontent.com/DavidHDev/react-bits/main/src/ts-tailwind/Animations/Magnet/Magnet.tsx |
| SplitText | `apps/web/src/components/reactbits/SplitText/SplitText.tsx` | https://raw.githubusercontent.com/DavidHDev/react-bits/main/src/ts-tailwind/TextAnimations/SplitText/SplitText.tsx |
| Status Mark | `apps/web/src/components/reactbits/StatusMark/StatusMark.tsx` | https://raw.githubusercontent.com/DavidHDev/react-bits/main/src/ts-tailwind/Micro/StatusMark/StatusMark.tsx |
| StarBorder | adapted into CSS only: `.lh-star-border` in `apps/web/app/globals.css` | https://reactbits.dev/ |

Licence text, from https://raw.githubusercontent.com/DavidHDev/react-bits/main/LICENSE.md:

```text
MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software as part of an application,
website, or product, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

Commons Clause Restriction

You may use this Software, including for any commercial purpose, so long as you do not sell,
sublicense, or redistribute the components themselves - whether alone, in a bundle, or as a ported
version.

The same restriction covers the React Bits tools (Background Studio, Texture Lab, Shape Magic,
Center Stage, Sound Lab and any tools added later) and the sounds in the sound library. You may not
sell, sublicense, or redistribute the tools or the sounds themselves, or offer the tools or a
substantially similar copy of them as a hosted service - whether alone, in a bundle, or as a ported
version.

What you make with the tools is yours to use. You can use exported code, images, videos, and audio
files in any personal or commercial application, website, or product, including paid ones. You may
not sell or redistribute the exports on their own, either individually or as the product itself,
such as a sound, texture, background, or template pack.

No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Magic UI

| Component | In this tree | Source |
| --- | --- | --- |
| Blur Fade | `apps/web/src/components/magicui/blur-fade.tsx` | https://magicui.design/r/blur-fade.json |

Licence text, from https://raw.githubusercontent.com/magicuidesign/magicui/main/LICENSE.md:

```text
MIT License

Copyright (c) Magic UI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Motion Primitives

| Component | In this tree | Source |
| --- | --- | --- |
| Text Effect | `apps/web/src/components/motion-primitives/text-effect.tsx` | https://motion-primitives.com/c/text-effect.json |

Licence text, from https://raw.githubusercontent.com/ibelick/motion-primitives/main/LICENCE.md:

```text
MIT License

Copyright (c) 2024 ibelick

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Aceternity UI

| Component | In this tree | Source |
| --- | --- | --- |
| Liquid Glass | `apps/web/src/components/ui/liquid-glass.tsx` | https://ui.aceternity.com/registry/liquid-glass.json |

This one is vendored but not yet in a manifest fragment, so the gate above does not reach it; its row
is still owed. The licence is not MIT. From https://ui.aceternity.com/licence:

```text
Licensing

Overview
This agreement outlines the permissions granted by our Aceternity License for each item available
for purchase or download on ui.aceternity.com. If purchasing for multiple team members, please
support the creators by selecting the appropriate team size license during checkout.

License Grant
The Aceternity License provides you with an ongoing, non-exclusive, worldwide license to use the
digital work ("Item").

Permitted Uses
- Create End Products: You can create unlimited end products for yourself or your clients.
- Distribution: End products may be sold, licensed, sub-licensed, or freely distributed.
- Modification: You may modify, manipulate, and combine the Item with other works to create
  derivative works. These resulting works are subject to this license.
- Multi-use: This license allows you to use an Item multiple times in various projects.

Prohibited Uses
- Re-distribution: You cannot re-distribute the Item as a stock image or its source files,
  regardless of modifications.
- Marketplace Restrictions: You cannot sell, resell, or distribute the Item or derivative works on
  any marketplace, including ui.aceternity.com and other platforms.
- Template Creation: You cannot create themes, templates, or derivative products to sell on any
  marketplace.

Enforcement
Violation of these terms will be pursued to the fullest extent of the law.

Sample End Products
End products include, but are not limited to: commercial or personal websites, mobile apps, web
apps, games, illustrations, wireframes, presentations, videos.

Additional Terms
- Third-Party Components: Some Items may contain components sourced from elsewhere with different
  license terms, such as open source or Creative Commons licenses. These components will be
  identified in the Item's description or downloaded files and will be governed by their respective
  licenses.
- Ownership: The author retains ownership of the Item but grants you a license under these terms.
  This agreement is between you and the Item's author. ui.aceternity.com (Aceternity) is not a party
  to this agreement.
```

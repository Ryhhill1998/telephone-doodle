> Suggested reading (in docs/plan/): 04-ui-design-brief.md

### Step 7. Design review gate (me, then Claude Code)

No PR until I approve.

1. I will review the interactive prototype (**https://claude.ai/artifact/HxHB2we3tHZBxYvmZcc3k1**, private to me) and send change requests. **Do not start any frontend step until I say "design approved".** Backend steps do not wait for this.
2. The design is two files: `prototype.html` (one self-contained, clickable page) and `README.md` (its structure, how to update it, and the publishing workflow). I will give you both, or the approved versions if I asked you to change them. Commit them unchanged to `frontend/design/` on branch `docs/design-reference` and open a PR. No screenshots and no other export formats. In the PR description, list the rail buttons that show each screen and state. The Main design artifact already holds this version, so nothing is published in this PR unless the file changed during review.
3. From then on, `frontend/design/prototype.html` is the visual and interaction source of truth. Follow `frontend/design/README.md` whenever a feature changes the design: update `prototype.html` in the same PR as the feature, publish that PR's version to the **WIP** design artifact and link it in the PR description, and after the PR merges publish the committed file to the **Main** design artifact. If a screen needed in the build is missing from the prototype (for example a wide-screen reveal or the custom colour picker popover), add it to the prototype first, in that PR, as the README describes.

---

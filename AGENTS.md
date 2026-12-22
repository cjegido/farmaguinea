# FarmaGuinea UI implementation rules

For every new private-panel or mobile feature:

- Design mobile-first and keep the primary task visible with minimal scrolling.
- Group secondary settings into clearly named native disclosure panels (`details` / `summary`) instead of extending a long always-open form.
- Use `box-sizing: border-box`, `min-width: 0`, `max-width: 100%`, and grid columns with `minmax(0, 1fr)` for form controls and actions.
- Buttons must stay inside their parent at 320px viewport width. Use a single full-width action when two actions would be cramped; allow labels to wrap.
- Do not use inline sizing/layout styles for new controls. Add reusable classes in the relevant stylesheet.
- Check that fixed navigation does not cover the final content, and that disclosure links (including hash links) open their target panel.
- Keep the interface focused on pharmacy tasks; add a control only when it removes work or supports a required workflow.

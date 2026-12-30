# Build kit

The prompts that built the app in Google AI Studio, in the order we used them. The finished code is in [source-code](../source-code/), so you do not need this folder to run the app.

1. Send `1-main-prompt.txt` with `reference-prototype.html`, `sample-data.json`, `translations.json`, `ticket-art.svg` and the three `ticket-demo` pictures in [screenshots](../screenshots/).
2. Read the plan that AI Studio returns, then send `3-reply-to-the-plan.txt`.
3. Send the prompts in `2-follow-up-prompts.txt` one at a time.
4. Send the eight files in `upgrades`, one at a time. Test the app after each one.

After that, we inspected the app and corrected the code. `inspection-report.md` lists the faults and the changes. The later patch files are not here, because the source code already has their changes.

Put your own values in place of `your.name@example.com` and `your-firebase-project-id`.

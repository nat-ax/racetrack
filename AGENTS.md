## Code Review Rules

- Flag concrete issues introduced by the PR, especially broken commands, missing error handling, and documentation that disagrees with the code or CI. Explain which scenario is affected and what goes wrong.
- Evaluate the code and feature implementation.
- Follow the style of nearby files. Flag formatting when it affects syntax or makes behavior hard to understand. Prettier handles routine formatting in CI.
- Check that the PR updates the relevant contributor logs under `ai-logs/`. For AI-assisted work, look for short, numbered entries explaining what was asked, what was kept, and what was changed or rejected and why. For a PR without AI assistance, look for `No AI used` or remind to add an AI log entry.

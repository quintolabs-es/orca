# Folder-based Orca fork requirements

- A workspace is bound to an existing or newly created local folder. Two workspaces cannot use the same folder.
- Sessions are independent chats started in their workspace folder. Multiple sessions and agents, including Claude and Codex, can run concurrently.
- A session can be forked, copying its conversation into a new independent session. No conversation history is shared automatically between sessions.
- Show workspaces and their sessions together in the sidebar. Workspaces can be collapsed. Keep sessions until explicitly deleted; deleting a session removes its stored conversation and session data.
- Show working, waiting for you, and done statuses. Done means the completed response has not yet been read; clear the indicator when the user reads it.
- Ignore Git when determining workspace boundaries, context and information sharing. Do not create branches or worktrees. Hide Git-related interface and avoid Git background activity in this experience.
- Retain the chat interface, supported agents, account switching and usage displays.
- Use a separate application identity and data directory so the fork starts with an empty workspace list without changing the existing Orca installation. Retain the Orca name.
- Keep changes contained to make incorporating upstream changes practical. The target is the public quintolabs-es/orca repository, initialized from a single upstream snapshot.

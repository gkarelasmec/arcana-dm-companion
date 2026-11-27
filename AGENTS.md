# Frontend changes

Implement UI changes in Vue components. When a feature still uses the legacy renderer, migrate the affected UI to Vue before changing its behavior. Reuse the existing storage and domain operations through the integration layer.

Use Material Design Icons (`@mdi/js`) for new or updated icons in Vue.

# Publishing changes

Apply every change in the local workspace and verify it there before publishing. If a local preview is running, rebuild or refresh it and verify that it serves the updated build.

After completing and verifying a requested change, commit the task changes and push the working branch to GitHub. Verify that the remote branch points to the pushed commit. Merge into the default branch when the user requests a merge.

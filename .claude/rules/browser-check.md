# Rule: verify visual work in the browser

- After changing any page under `projects/`, open it in the built-in browser before reporting it as done.
- A page that "loads" is not enough: check the console for errors and take a screenshot of the area the change affects.
- If the 3D view is blank, check whether the object is culled by the camera (`frustumCulled`) before changing the geometry.
- When a check cannot be run (for example the CDN is unreachable from the session), say so explicitly and name what was not verified.

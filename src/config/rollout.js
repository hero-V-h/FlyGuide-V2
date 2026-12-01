// OD-5 / §21: launch-wave visibility, applied after the build phase filter.
// Countries in the build but not in `show` stay in the data and are not rendered.
// The build sets the default for each phase (see scripts/build.mjs); change `show` to stage a launch.
var ROLLOUT = ROLLOUT_DEFAULT;

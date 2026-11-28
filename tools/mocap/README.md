# Motion capture

`assets/mocap.json` holds martial arts clips baked from the CMU Graphics Lab Motion Capture Database
(mocap.cs.cmu.edu): karate kicks and punches (subject 135), a tornado kick (88), and a tai chi form (12).

1. Put the ASF/AMC files in `tools/mocap/raw/` (for example `135.asf`, `135_04.amc`; they are not kept here).
2. Use `python look.py 135_04 300 468 4` to make stick-figure contact sheets and list strike peaks, then pick segments.
3. List the segments in `specs.json`. Each entry takes `from`, `to`, `hit` and `face_at` (frames at 120 fps), plus
   `hands` (`fist`, `open` or the default grip) and `move` (how much of the horizontal travel to keep).
4. Run `python bake.py specs.json ../../assets/mocap.json`.

The retarget is T-pose to T-pose onto the UAL mannequin. Each bone takes the mocap bone's world rotation over its own
T-pose, after a small correction per bone. The pelvis height is scaled by leg length.

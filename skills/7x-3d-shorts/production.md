# Directing a new episode

Keep a project folder with cast choices, asset credits, script, cues, selected preview images, scene/, and versioned exports. In a resumed chat, read the approved choices before proceeding.

## Casting and scene development

- The included character is one option, an adult man with short hair, stubble, casual shirt, jeans and sneakers. The shirt is lightened in the example shader. Offer other roles and looks according to the subject. Use local models, creator-supplied assets or appropriately licensed sources. For each proposed model check texture files, actual anatomy, scale, skin weights and rest pose. Never silently substitute this character for a selected one.
- For a visual choice, show three equally sized, labeled views with a shared camera, light and pose. State which are concept descriptions if assets are unavailable. Evaluate an uploaded model in a neutral turntable pose before animation.
- Keep a small cue table with start, end, spoken phrase, action, camera, visible parts before and after, contact targets and caption. Inspect the actual audio with listening or word timestamps. Silence detection locates pauses only. Use an SRT with sequential indices and HH:MM:SS,mmm timestamps.
- Sketch scale in meters. Parent moving parts at hinge axes, give skinned characters head and limb targets and test the extremes. In a vehicle, keep the actor and controls in the same coordinate system. Use a rig-specific bone map. The sample joint names and limb lengths apply to the included GLB only.
- Example adaptation for an elevator story: show a maintenance worker beside a shaft in a lobby, then remove one wall to reveal cables and the counterweight. Track the two masses moving in opposite directions. Keep the lobby, outfit and lighting consistent. Choose the setting from the brief each time.

## Renderer

The bundled assets/raft project demonstrates a complete 29.4-second sequence using Three.js r170 with a procedural water texture, an articulated character and timed camera cuts. It has no narration. For a new project copy only index.html and lib/ to a dedicated scene folder, add the selected assets and write a fresh film.js. Read assets/raft/film.js for the pose, shader and timing examples. For an explicit raft remake, copy the entire example and retime it.

Use relative paths for all scene assets and modules. Keep secrets, recordings and unrelated files outside scene/. Serve only trusted static project files. The renderer uses loopback HTTP and blocks external requests in the page. The browser must support WebGL2. The page sets window.ready=true after loading, exposes window.frame(seconds), renders the requested time deterministically and returns renderer.domElement.toDataURL('image/jpeg',0.954).split(',')[1]. Use a fixed pixel ratio of 1 and an even portrait frame size. Evaluate motion from absolute time so previews and final frames agree. Set the camera aspect to 9/16.

Run these from the project directory, replacing SKILL_DIR with the actual absolute skill directory. Check prerequisites first. Use a project virtual environment if needed. Use installed Chrome or install Playwright Chromium. FFmpeg and ffprobe must be on PATH with libass, libx264 and AAC support.

    python -m pip install playwright
    python -m playwright install chromium
    python "SKILL_DIR/scripts/render.py" scene voice.mp3 checks-v1 --preview 0.2,2.5,5.0
    python "SKILL_DIR/scripts/render.py" scene voice.mp3 export-v1 --srt captions.srt
    ffmpeg -v error -i export-v1/captioned.mp4 -vf "fps=1/2,scale=216:384,tile=5x3" -frames:v 1 contact.jpg
    ffmpeg -v error -i export-v1/clean.mp4 -f null -

Choose preview times inside the actual recording. Adjust the contact sheet sampling and tile count to cover all shots. For non-Latin text pass --font with an installed family that covers the script. Inspect glyphs. Use fresh output directories. The renderer preserves JPEG frames for diagnosis. If the recording has unusual stream metadata, check the decoded duration and correct the timeline before exporting. If WebGL fails, try a supported Chromium environment or build in Blender. Report any remaining production issue precisely.

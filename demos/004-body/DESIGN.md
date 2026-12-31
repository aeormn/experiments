# Body: design

A rough test, and a draft. The question for us: **does the carved look survive a whole figure that
walks?** The plan and the four ways to judge it are in the [main design document](../../DESIGN.md#body).
People come from the [portrait builder](../../components/portraits/DESIGN.md).

First version: 2026-12-30.

## What there is

- **One man of about 35,** in a belted tunic, trousers and boots. He stands or walks in place, on a round stand
  whose planks pass under him. The planks show whether his feet slip.
- **Six sliders for proportions,** each from 60% to 140% of the usual figure, which is 6 heads tall.
- **A close view** that matches Portrait, and a **silhouette** without the stand.
- **A link from Portrait works too,** once its ending is pasted here. The body is still the same man's: only his weight,
  frame, skin and cloth follow the person. Women, heavy people and long hair haven't been designed for.

## How it works

- **The feet lead.** Each is placed on the ground first and moves with it exactly, rolling from heel to toe.
  The knees follow from that, and the hips are as high as both legs allow.
- **Longer legs take longer, slower steps.** So other proportions need no other animation.
- **Every plane stays flat.** Points move with the bones and planes are lit anew each frame. At a joint, one ring of points
  turns halfway, so that a knee or an elbow keeps its width.
- **The tunic lies on whichever leg is further out,** and is pushed away from the thighs.
- **The face stays still.** The head moves less than the shoulders, and the eyes keep looking at the viewer.

## Measured

Through a whole cycle, with the usual figure and with extreme legs, torso and all sliders together: no foot slips or sinks into
the floor, and every leg reaches. No plane turns by more than 15° in a frame, so nothing flickers. With the usual figure,
extreme legs and a short torso, no thigh comes through the tunic.

## Known weaknesses

- **Feet slide for a moment** when he starts or stops.
- The sleeves are separate tubes, and an edge shows where they meet the chest.
- With narrow shoulders or very short legs, arms and hands pass through the tunic.
- Clothes are cut more evenly than faces, and have few folds.

## Working on it

- [skeleton.ts](src/skeleton.ts): lengths of the bones, and where they are in a pose.
- [motion.ts](src/motion.ts): standing and walking.
- [figure.ts](src/figure.ts): the planes of the body and clothes.
- [floor.ts](src/floor.ts), [main.ts](src/main.ts): the stand, and the page.

# Crate filling, palletizing, and coordinate frames – 135 minutes

**Objective**
You can fill a crate in rows and columns using X and Y offsets, apply a Z offset for multi-layer palletizing, and explain the difference between the Base, Tool, and User frames.

**Materials**
Doosan M1013 with Dr. Dart, electric OnRobot two-finger gripper, workstation table, grid tray for crate filling, mini-pallet for palletizing, angled fixture, emergency stop button.

**PPE**
No loose clothing. Long hair must be tied back. Safety shoes.

---

## Part 1: Crate filling in rows and columns – 75 minutes

### Introduction
Program the cobot to place objects into a grid crate by calculating row and column positions along the X and Y axes. Ensure you disable blending at each drop-off point so the gripper stops completely before releasing the product.

### Steps

1. Visually inspect the workspace and clear it.
   Switch on controller power.
   Wait for the teach pendant to boot.
   Release the emergency stop.
   Test the emergency stop button.
   Press Servo On.
   See Information Sheet: Safe startup and shutdown.
   Note: What did you check? ______

2. Move the cobot to a safe Home position using Move Joint.
   Note: What position is the arm in? ______

3. Move the cobot to an approach point directly above the first position in the crate.
   Note: Is the path clear of obstacles? ______

4. Move the cobot straight down via Move Line to the drop-off point in the first row and column.
   Note: Does the TCP align with the target slot? ______
   > [!TIP]
   > Set blending to zero at the drop-off point so the cobot comes to a complete stop before opening the gripper.

5. Open the gripper to release the object and wait for a short duration to stabilize.
   Note: Did the gripper release the object cleanly? ______

6. Retract straight upward using Move Line to the approach point.
   Note: Did the object clear the crate walls vertically? ______

7. Program the next positions by adding a fixed step size in the X direction for columns and the Y direction for rows until the crate is full.
   Note: What is the step size in millimeters between two columns? ______

---

## Part 2: Working with User frames and multi-layer palletizing – 60 minutes

### Introduction
Define a custom User frame on an angled fixture to make programming easier. Then, program a multi-layer palletizing sequence by shifting the Z coordinate upward for each new layer.

### Steps

1. Select the User frame menu on the teach pendant and jog the cobot to define the origin and axes on the angled fixture.
   Note: Which three points did you use to define the User frame? ______
   > [!SAFETY]
   > Always verify that the defined User frame axes match the physical orientation of your workpiece before starting any automated movement.

2. Move the cobot to the first position of the bottom layer using the newly created User frame.
   Note: Does the cobot follow the angle of the fixture correctly? ______

3. Complete the first layer across the X and Y axes.
   Note: How many items fit in a single layer? ______

4. Add a Z offset equal to the product height to start the second layer on top of the first layer.
   Note: What is the height of one product in millimeters? ______

5. Run the complete multi-layer stacking cycle at low speed with your hand near the emergency stop button.
   Note: Did the cobot stack the layers without collisions? ______

---

## Checkpoint

| Checkpoint criterion | Achieved | Partly | Not achieved |
|---|---|---|---|
| Safe startup and Home position check | [ ] | [ ] | [ ] |
| Crate filling in rows and columns using X/Y offsets | [ ] | [ ] | [ ] |
| Blending disabled at pick and drop points | [ ] | [ ] | [ ] |
| User frame defined and applied on angled fixture | [ ] | [ ] | [ ] |
| Multi-layer palletizing executed with Z offset | [ ] | [ ] | [ ] |

---DOCENT---

## Instructor Guide

### Pedagogical Intent
This practical session bridges single pick-and-place tasks with structured industrial patterns. Students learn how coordinate systems simplify complex spatial programming and how mathematical offsets automate repetitive grid and stack geometries.

### Coaching Points
- Emphasize that User frames prevent the need to manually calculate complex diagonal coordinates when a fixture is placed at an angle.
- Check that students disable blending at drop-off points. If blending remains active, the cobot will not release objects accurately inside the crate slots.
- Remind students to test programs at low speed during the first run of a new multi-layer stack.

### Anticipated Student Mistakes
- Students often forget to switch from Base frame to User frame, resulting in motion errors relative to the angled fixture.
- Forgetting to increment the Z axis for layer changes, causing the second layer to crash into the first layer.
- Leaving blending enabled on drop-off waypoints, leading to inaccurate placements.

### Safety Limits
- Force limit is capped at 25 N in the safety settings.
- Keep emergency stop buttons within reach during the first execution of new grid and palletizing programs.

### Answer Key / Expected Observations
- Step 1 (Part 1): Workspace clear, controller powered, e-stop tested, servo on active.
- Step 7 (Part 1): Step size depends on product dimensions (e.g., 50 mm between columns).
- Step 1 (Part 2): Origin point, X-axis point, and Y-axis point.
- Step 3 (Part 2): Depends on fixture size (e.g., 4 items per layer).
- Step 4 (Part 2): Product height value in mm (e.g., 30 mm).
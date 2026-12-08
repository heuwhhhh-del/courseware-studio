# Pick and place, loops, and stacking – 140 minutes

**Objective**
You can run a pick-and-place cycle with approach and retreat points, use a loop with a counter variable, and apply a Z offset to stack parts.

**Materials**
Doosan M1013 with Dr. Dart, electric OnRobot two-finger gripper, three aluminum blocks, workstation table, emergency stop button.

**PPE**
No loose clothing. Long hair must be tied back.

---

## Part 1: Pick and place with approach and retreat – 80 minutes

### Introduction
Program the cobot to pick up an aluminum block from a pickup spot and place it at a drop-off spot. Use approach and retreat points to prevent collisions. Disable blending at the pick and place points.

### Steps

1. Visually inspect the workspace and clear it, switch on controller power, wait for the teach pendant to boot, release the emergency stop, test the emergency stop button, and press Servo On.
   See Information Sheet: Safe startup and shutdown.
   Note: What did you check? ______

2. Move the cobot to a safe Home position.
   Note: What position is the arm in? ______

3. Move the cobot using Move Joint to an approach point directly above the pickup spot.
   Note: Is the path clear of obstacles? ______

4. Move the cobot using Move Line straight down to the pick point.
   Note: Does the TCP align with the block? ______
   > [!TIP]
   > Set blending to zero at the pick point so the cobot comes to a complete stop before closing the gripper.

5. Close the gripper to grasp the block and wait for a short duration to stabilize the grip.
   Note: Did the gripper secure the block? ______

6. Retract straight upward using Move Line to the approach point.
   Note: Did the block clear the surface vertically? ______

7. Move via Move Joint to a point directly above the drop-off location.
   Note: How did the arm travel to the drop zone? ______

8. Descend using Move Line to the drop-off point without blending.
   Note: Is blending set to zero? ______

9. Open the gripper to release the block.
   Note: Did the block release cleanly? ______

10. Retract straight upward using Move Line and return to Home.
    Note: Is the cobot back in the Home position? ______

---

## Part 2: Counted stacking with a loop and a Z offset – 60 minutes

### Introduction
Use a loop (Repeat) and a Z offset variable to stack three blocks on top of each other. Each time the loop repeats, the stacking height increases by the exact height of one block.

### Steps

1. Create a new program folder in Task Builder and name it "Stacking_Task".
   Note: What is the project name? ______

2. Insert a Loop (Repeat) block and set the counter to 3 cycles.
   Note: How many times will the loop execute? ______

3. Inside the loop, program the pick motion from the starting position using Move Joint and Move Line.
   Note: Are the motion commands in the correct order? ______

4. Add a Z offset variable to the drop-off waypoint so that the Z coordinate increases by the block height with every loop iteration.
   Note: What is the height value of one block? ______

5. Run the program at low speed with your hand near the emergency stop button.
   > [!SAFETY]
   > Never press Servo On if anyone is still inside the workspace. Never press Servo On if the emergency stop button has not been tested. Keep your hand ready to press the emergency stop button during the first test run.
   Note: At what speed percentage did you test? ______

6. Verify that the three blocks form a stable vertical stack without colliding.
   Note: Did all three blocks stack correctly? ______

---

## Checkpoint table

| Checkpoint | Achieved | Partly | Not achieved |
|---|---|---|---|
| Pick-and-place cycle runs with approach and retreat points | [ ] | [ ] | [ ] |
| Blending is disabled at the pick and drop-off points | [ ] | [ ] | [ ] |
| Loop with counter variable runs correctly | [ ] | [ ] | [ ] |
| Z offset stacks the blocks accurately | [ ] | [ ] | [ ] |

---DOCENT---

## Instructor Guide

### Pedagogical Intent
Students learn to combine precise linear movements (Move Line) with safe open-space transfers (Move Joint) and apply a loop with a Z offset for stacking. This bridges basic point-to-point motion from Week 2 with repetitive production logic.

### Coaching Points
- Emphasize why blending must be zero at pick and place points. The cobot must stop before opening or closing the gripper.
- Check that students use Move Line for the vertical descent and ascent to avoid knocking over adjacent blocks.
- Verify that the Z offset calculation correctly multiplies the block height by the loop counter value.

### Expected Mistakes
- Leaving blending active at the pick point, causing the cobot to swipe past the block instead of stopping on it.
- Forgetting to include retreat points, leading to collisions when moving sideways across the table.
- Incorrectly calculating the Z offset, causing the second block to smash into the first block or hover in mid-air.

### Safety Limits
- Force limits must remain active as configured.
- Students must test new programs at reduced speed with a hand near the emergency stop button.
- Ensure the workspace is cleared of loose tools before starting the stack routine.
- Always execute the mandatory 5-step startup and safe shutdown procedures.
# Positions and motion: Move Joint, Move Line, and Move Circle – 135 minutes

**Objective**
You can select the correct motion command (Move Joint, Move Line, or Move Circle), build a movement track using waypoints and blending, set and check the Tool Center Point (TCP), and change the tool orientation using Rx, Ry, and Rz.

**Materials**
Cobot arm with controller, teach pendant, pen tool, paper sheet on workstation table, emergency stop button.

**PPE**
No loose clothing. Long hair must be tied back.

---

## Practical assignment: Drawing paths, TCP checks, and orientation

### Introduction
Program the cobot to draw shapes on paper using a mounted pen. You will test the three motion types, apply blending for smooth corners, check the TCP, and adjust tool orientations.

### Steps

1. Visually inspect the workspace and clear it.
2. Switch on controller power.
3. Wait for the teach pendant to boot.
4. Release the emergency stop.
   See Information Sheet: Safe startup and shutdown.
   Note: What is the status on the teach pendant? ______
5. Test the emergency stop button.
   Note: Did the emergency stop cut motor power? ______
6. Press Servo On.
   Note: Are the brakes released? ______
7. Move the cobot to a safe Home position.
   Note: What position is the arm in? ______
8. Mount the pen tool securely to the robot flange and set the Tool Center Point (TCP) in the software to the tip of the pen.
   > [!TIP]
   > The TCP is the active working tip of your tool. If the TCP is wrong, your shapes will shift in space.
   Note: Does the TCP match the pen tip? ______
9. Move the cobot using Move Joint to an approach point directly above the paper.
   Note: Is the path clear of obstacles? ______
10. Move the cobot using Move Line straight down until the pen touches the paper.
    Note: Does the pen touch the paper without excessive force? ______
11. Draw a straight line on the paper using Move Line.
    Note: Is the line straight? ______
12. Trace a square as a movement track by combining four straight moves, and add blending to the corners to keep the motion smooth.
    Note: Are the corners smooth? ______
13. Draw a circle on the paper using Move Circle.
    Note: Did the cobot follow the circular arc? ______
14. Change the tool orientation using rotations around Rx, Ry, and Rz to tilt the pen and observe how the tool angle changes relative to the paper.
    Note: How does the angle affect the drawn line? ______
15. Move the cobot to the Home position.
    Note: Is the arm in the Home position? ______
16. Switch Servo Off.
    Note: Are the motors disabled? ______
17. Shut down the software on the teach pendant.
    Note: Has the operating system closed? ______
18. Power off the controller.
    Note: Is the main power off? ______

### Checkpoints

| Checkpoint | Achieved | Partly | Not achieved |
|---|---|---|---|
| Safe startup and Home position | [ ] | [ ] | [ ] |
| TCP set and checked for the pen | [ ] | [ ] | [ ] |
| Straight line drawn with Move Line | [ ] | [ ] | [ ] |
| Square traced with blending | [ ] | [ ] | [ ] |
| Circle drawn with Move Circle | [ ] | [ ] | [ ] |
| Tool orientation changed via Rx, Ry, Rz | [ ] | [ ] | [ ] |
| Safe shutdown executed | [ ] | [ ] | [ ] |

---DOCENT---

## Instructor Guide

### Pedagogical Intent
This practical builds spatial awareness and precision in motion programming at NLQF Level 3. Students move from basic manual jogging and safety checks to programming targeted Cartesian paths (lines, squares, circles) and managing tool frames (TCP and orientation angles Rx, Ry, Rz). Working in pairs on station rotation ensures hands-on machine practice.

### Coaching Points
- Emphasize why blending is needed for continuous drawing tracks (preventing the robot from stopping at every corner).
- Check that students physically verify the TCP tip before letting the robot touch the paper to avoid damaging the pen or paper surface.
- Ensure students understand that Move Joint (Move Joint) uses joint angles for fast open-space travel, while Move Line (Move Line) forces the TCP along a straight Cartesian path.

### Expected Shop-Floor Mistakes
- **Incorrect TCP setting:** Students set the flange center instead of the pen tip, causing the pen to dig into the paper or miss it entirely.
- **Singularity during orientation changes:** Students rotate J5 or wrist joints into a fully stretched posture, causing the controller to halt.
- **Blending left active on start/stop points:** Students use blending on exact start points, causing rounded corners where sharp entry is required.

### Safety Limits
- Keep cobot speed reduced during initial tests on paper.
- Keep a hand close to the emergency stop button during the first run of any new movement track.
- Verify that the workspace is clear before executing Move Joint motions.

### Answer Key / Expected Observations
- **Step 8 (TCP):** The TCP coordinates must match the physical distance from the tool flange to the pen tip.
- **Step 11 (Move Line):** The drawn line must be straight and clean.
- **Step 12 (Blending):** Corners of the square should be smooth arcs rather than sharp 90-degree stops when blending radius is applied.
- **Step 13 (Move Circle):** The path must form a closed circular arc using intermediate and end points.
# Inputs, outputs, and subroutines – 240 minutes

**Objective**
You can start a task with a push button, switch an output lamp, use a sensor signal to wait, and build subroutines with clear names.

**Materials**
Cobot with teach pendant, electric two-finger gripper, three push buttons (start, pause, crate-swap), one indicator lamp, optical sensor, aluminum blocks, workstation table, emergency stop button.

**PPE**
No loose clothing. Long hair must be tied back. Safety shoes.

---

## Part 1: Theory of 24V DC I/O and program logic – 40 minutes

### Introduction
Learn how the cobot communicates with the outside world using digital signals, sensors, and buttons. You will also learn how to structure a program with subroutines.

### Steps

1. Read about inputs and outputs.
   A digital signal has only two states: ON (1) or OFF (0).
   The standard for control electronics in machinery is 24V DC.
   An Input is a signal the cobot reads from a push button, limit switch, or sensor.
   An Output is a signal the cobot sends to a gripper, indicator lamp, or another machine.
   Note: ______

2. Study Flange I/O and Controller I/O.
   Grippers and wrist-mounted sensors connect to the Flange I/O at the end of the arm.
   External push buttons, safety sensors, and machine interfaces run through the Controller I/O.
   Note: ______

3. Learn about the six universal programming building blocks.
   Every program consists of Move, Wait, Repeat or Loop, If/Else, Subroutines, and Output commands.
   A Wait command pauses the program for a fixed duration or until an external signal arrives.
   An If/Else block makes decisions based on sensor readings or variables.
   Note: ______

4. Review program structure and craftsmanship.
   Give each assignment its own project folder and use descriptive names instead of generic labels.
   Name your waypoints clearly, such as Above_Pick, Pick, Above_Place, Place, and Home.
   Note: ______

---

## Part 2: Integrated I/O task with buttons and lamp – 75 minutes

### Introduction
Program the cobot to wait for a start button, run a pick-and-place cycle, check a pause button, and turn on a 'done' lamp when finished.

### Steps

1. Visually inspect the workspace and clear it.
   Switch on controller power.
   Wait for the teach pendant to boot.
   Release the emergency stop.
   Test the emergency stop button.
   Press Servo On.
   See Information Sheet: Safe startup and shutdown.
   Note: ______
   *(Estimated time: 10 minutes)*

2. Open the control interface.
   Create a new project folder with a clear name.
   Note: ______
   *(Estimated time: 5 minutes)*

3. Configure the start button as a digital input on the Controller I/O.
   Note: ______
   *(Estimated time: 10 minutes)*

4. Add a Wait command in your program task.
   Wait until the start button input becomes ON.
   Note: ______
   *(Estimated time: 10 minutes)*

5. Program a pick-and-place movement sequence.
   Use Move Joint and Move Line.
   Note: ______
   *(Estimated time: 20 minutes)*

6. Insert a check for the pause button input during the movement loop.
   Use an If/Else block.
   Note: ______
   *(Estimated time: 10 minutes)*

7. Set a digital output to turn on the 'done' lamp when the complete task finishes.
   Note: ______
   *(Estimated time: 10 minutes)*

---

## Part 3: Sensor sorting, subroutines, and analog demo – 60 minutes

### Introduction
Use a sensor signal to sort products with a Wait and If/Else structure, build your own Grip and Release subroutines, and observe an analog I/O demonstration.

### Steps

1. Program a Wait command.
   Pause the program until an optical sensor detects an aluminum block.
   Note: ______
   *(Estimated time: 10 minutes)*

2. Add an If/Else block.
   Check the sensor state.
   Direct the cobot to a specific drop-off location based on the result.
   Note: ______
   *(Estimated time: 15 minutes)*

3. Wrap your pick movements into a reusable subroutine.
   Name the subroutine "Grip_Part".
   Note: ______
   *(Estimated time: 10 minutes)*

4. Wrap your place movements into a reusable subroutine.
   Name the subroutine "Release_Part".
   Note: ______
   *(Estimated time: 10 minutes)*

5. Watch the teacher demonstrate an analog I/O signal.
   Observe how it transmits a continuous measured value along a scale.
   Note: ______
   *(Estimated time: 15 minutes)*

---

## Part 4: Cleanup and code review – 35 minutes

### Introduction
Review your program structure, clean up messy code, and shut down the cobot safely.

### Steps

1. Check your program code for descriptive waypoint names.
   Remove any unused steps.
   Note: ______
   *(Estimated time: 10 minutes)*

2. Move the cobot to a safe Home position.
   Note: ______
   *(Estimated time: 10 minutes)*

3. Stop the active task.
   Switch off motor power via Servo Off.
   Shut down the system software on the teach pendant.
   Switch off controller power.
   Note: ______
   *(Estimated time: 15 minutes)*

---

### Checkpoint

| Criteria | Achieved | Partly | Not achieved |
|---|---|---|---|
| Starts and pauses a task with push buttons using Input and If | [ ] | [ ] | [ ] |
| Switches an output and waits for a sensor signal using Wait | [ ] | [ ] | [ ] |
| Builds a tidy program with subroutines and clear names | [ ] | [ ] | [ ] |

---DOCENT---

### Instructor Guide & Answer Key

**Pedagogical Intent**
This lesson transitions students from pure motion programming to interactive automation. Students learn that a cobot does not run in isolation but interacts with physical buttons, lamps, and sensors. The focus is heavily on craftsmanship: naming conventions, clean subroutine organization, and logical flow control using If/Else and Wait blocks.

**Coaching Points**
- Emphasize that a Wait block will hang the program indefinitely if the expected input signal never goes high. This is the #1 cause of student programs "freezing". Teach students to check the live I/O monitor when this happens.
- Ensure students use meaningful subroutine names ("Grip_Part") rather than default names like "Sub_1".
- Enforce the rule that blending must remain zero at pick and place points, even when subroutines are used.

**Anticipated Student Mistakes**
- Wiring or assigning inputs to the wrong Controller I/O channels.
- Forgetting to invert or correctly evaluate the If/Else condition for sensor sorting.
- Leaving the robot in an extended posture when calling subroutines, leading to singularity issues.

**Safety Limits**
- Force limit remains capped at 25 N in safety settings.
- Verify that emergency stop and protective stop functions are fully tested before running automated loops with external I/O triggers.

**Answer Key for Student Notes**
- Part 1: Students should record definitions of digital ON/OFF states, 24V DC standard, difference between Flange I/O and Controller I/O, and the six programming building blocks.
- Part 2: Students note I/O channel numbers, waypoint names, and confirmation that the lamp lights up on completion.
- Part 3: Students record sensor input status, routing logic for If/Else, and subroutine structure.
- Part 4: Students note cleanup actions and final Home position verification.
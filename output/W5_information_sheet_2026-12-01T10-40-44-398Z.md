# Working with Inputs and Outputs

Learning objective: You can control the cobot program with external push buttons and sensors using inputs, outputs, Wait blocks, If/Else decisions, and subroutines.

[AI_IMAGE: minimalist technical diagram showing a cobot controller connected to buttons, a sensor, and a stack light via 24V DC signals]

## How to use inputs and outputs

Industrial automation relies on electrical signals to let the cobot talk to its environment. The standard voltage for control electronics in machinery is 24V DC. 

An Input is a signal that the cobot reads from a push button, a limit switch, or a sensor. The cobot waits for this signal or uses it to make a choice. An Output is a signal that the cobot sends to a gripper, an indicator lamp, or another machine. 

Digital signals have only two states: ON (1) or OFF (0). Analog signals transmit a continuous measured value along a scale, such as distance, weight, or pressure.

## Where signals connect

Connect grippers and compact wrist-mounted sensors to the Flange I/O at the end of the arm. Connect external push buttons, safety sensors, and machine interfaces to the Controller I/O.

To test and diagnose external sensors and push buttons in real time, open the live I/O monitor on your teach pendant. This screen shows the status of both Controller I/O and Flange I/O channels.

## Programming building blocks for logic

Building a reliable production cycle requires six universal programming building blocks. Four of these blocks control program logic:

- Wait: Pauses the program for a fixed duration or until an external input signal changes state.
- If/Else: Makes decisions based on sensor readings, inputs, or program variables.
- Repeat or Loop: Repeats a sequence of steps using a counter or a condition.
- Subroutines: Reusable, named sub-programs such as dedicated grip or release routines.

When you use an If/Else block, the cobot checks a condition. If the condition is true, it runs one set of steps. If the condition is false, it runs an alternative set of steps.

## Program structure and craftsmanship

Clean programming prevents errors and helps others understand your work. Follow these rules for every assignment:
- Give each program its own project folder.
- Use descriptive names for tasks and subroutines instead of generic default labels.
- Name waypoints clearly, such as Above_Pick, Pick, Above_Place, Place, and Home.
- Put a brief header note at the top of your program stating the author, date, and purpose.

> [!TIP]
> Always check the live I/O monitor before you troubleshoot a program that hangs. If a program stops at a Wait block, verify that the physical sensor or button is sending the expected 24V DC signal.

---DOCENT---

## Instructor Notes and Guidance

### Pedagogical Intent
This information sheet supports week 5 of the cobot course. Students transition from purely spatial movements to interactive automation. They learn how physical signals bridge the gap between the cobot and external hardware.

### Coaching Points
- Emphasize that 24V DC is standard in industrial machines. Remind students never to bridge wiring without checking the schematic.
- Demonstrate the live I/O monitor on the teach pendant early. Have students manually press buttons to watch the digital inputs change from 0 to 1 on the screen.
- Reinforce naming conventions. Students often leave default names like Waypoint_1, which makes debugging complex logic difficult later.

### Anticipated Student Mistakes
- Hanging programs: Students often place a Wait block for an input signal that is wired incorrectly or never triggered, causing the cobot to freeze indefinitely.
- Confusing inputs and outputs: Students frequently assign an output command to read a sensor, or try to light a lamp using an input port.
- Skipping subroutines: Students write long, repetitive blocks of code instead of creating modular grip and release subroutines.

### Safety Limits
- Visually inspect and clear the surrounding area before every startup, and test the emergency stop.
- Ensure students verify that the workspace is clear before testing programs that rely on external button starts.
- Remind students that even when operating via external push buttons, the emergency stop must remain within reach at all times.
- Follow the mandatory shutdown procedure by moving the robot to its Home position, switching Servo Off, shutting down the operating system via the teach pendant menu, and then powering off the controller.
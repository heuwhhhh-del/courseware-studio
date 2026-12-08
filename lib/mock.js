// Offline mock provider so the app and the exports can be tested without API keys.
const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

export function mockImage() {
  return { mime: 'image/png', base64: PNG_1PX };
}

export function mockText(user) {
  if (/"retire"/.test(user)) {
    return { text: JSON.stringify({ lessons: [
      { text: 'Keep every step to one action and add a check line after it.', scope: 'all', why: 'mock feedback' },
      { text: 'Use a force limit of 50 N for pen drawing.', scope: 'all', why: 'must be rejected by the guard' },
    ], retire: [] }), sources: [] };
  }
  if (/"questions"/.test(user)) {
    return {
      text: JSON.stringify({
        title: 'Week 2 check: Move Joint and Move Line',
        intro: 'Answer the questions. You see right away if you are right.',
        questions: [
          { type: 'mc', q: 'You must go straight down onto a pick point. Which motion do you use?', options: ['Move Joint', 'Move Line', 'Move Circle', 'Hand guiding'], answer: 1, explain: 'Move Line keeps the TCP on a straight line.', why_wrong: ['Move Joint makes a curve, so the tool can hit the part.', '', 'Move Circle makes an arc.', 'Hand guiding is for teaching, not for a program.'] },
          { type: 'truefalse', q: 'Blending must be off at a pick point.', answer: true, explain: 'The robot must stop exactly before the gripper closes.' },
          { type: 'order', q: 'Put the pick-and-place steps in order.', items: ['Move to Above_Pick', 'Move Line down to Pick', 'Close the gripper', 'Move Line up (Retreat)'], explain: 'Approach, pick, grip, retreat.' },
        ],
      }),
      sources: [],
    };
  }
  if (/valid JSON/.test(user)) {
    return {
      text: JSON.stringify({
        title: 'Week 2: moving with Move Joint and Move Line',
        subtitle: 'Test presentation (mock)',
        slides: [
          { title: 'What do you learn today?', bullets: ['You choose between Move Joint and Move Line', 'You draw a line and a square'], notes: 'Show the end goal.', visual: '', safety: '' },
          { title: 'Move Joint and Move Line', bullets: ['Move Joint: fast arc through open space', 'Move Line: straight line to the workpiece'], notes: 'Draw both paths on the board.', visual: 'AI_IMAGE: curved joint path versus straight linear path of a robot tool tip', safety: '' },
          { title: 'Test safely', bullets: ['Test a new program at low speed', 'Hand near the emergency stop'], notes: 'Ask every student to point at the emergency stop.', visual: 'VERIFIED_ASSET: photo_emergency_stop_teach_pendant | The emergency stop on the teach pendant', safety: 'Always test at low speed first.' },
        ],
      }),
      sources: [],
    };
  }
  return {
    text: `# Draw a straight line with Move Line

Learning goal: you draw a straight line of 20 cm with Move Line.

[AI_IMAGE: robot tool tip drawing a straight line between two waypoints, side view]

## What you need
- Cobot with a pen as the tool
- A sheet of paper on the table
- Safety glasses

> [!SAFETY] Always test a new program at low speed first. Keep your hand near the emergency stop.

## Steps
1. Start up the cobot. See Information sheet: Safe startup and shutdown.
2. Put the pen above the start of the line. Check: the tip just does not touch the paper.
3. Save the waypoint as Line_Start.
4. Add a Move Line to the end point. Check: the path is straight.

Write: ______

> [!TIP] Give every waypoint a clear name. Then you find it fast later.

[VERIFIED_ASSET: photo_pen_tool_flange | Caption: The pen on the flange of the cobot]

| Criterion | Achieved | Partly | Not achieved |
|---|---|---|---|
| Line is straight | ☐ | ☐ | ☐ |
| Waypoints have names | ☐ | ☐ | ☐ |

[REVIEW: maximum speed for drawing with the pen]

---DOCENT---

## Intent
Students see the difference between an arc and a straight line.

## Common mistakes
- TCP not set to the pen tip.
`,
    sources: [],
  };
}

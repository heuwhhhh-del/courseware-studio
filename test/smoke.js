// Offline check: full pipeline with the mock AI, then Word + PowerPoint export.
import fs from 'node:fs';
import path from 'node:path';
import { runPipeline } from '../lib/pipeline.js';
import { toDocx, toPptx } from '../lib/export.js';
import { getIdentity, buildKnowledge, getCurriculum } from '../lib/knowledge.js';
import { systemPrompt, draftPrompt } from '../lib/prompts.js';
import { imageAllowed } from '../lib/providers.js';

const out = path.resolve('output');
fs.mkdirSync(out, { recursive: true });
const id = getIdentity('smeot');
const base = { week: 2, level: 3, language: 'en', machine: 'doosan-m1013-smeot', identity: 'smeot', smeotContext: true, drafter: 'mock', reviewer: 'mock', humanizer: 'none', images: true, imageProvider: 'mock', maxImages: 3 };

const sys = systemPrompt(buildKnowledge(base), base);
const user = draftPrompt(getCurriculum(), { ...base, material: 'practical_assignment' });
console.log('system prompt chars:', sys.length, '| draft prompt chars:', user.length);
console.assert(sys.includes('=== START TRACK 1') && sys.includes('=== END TRACK 3'), 'all tracks in prompt');
console.assert(user.includes('Later weeks (do NOT cover yet)'), 'week boundary in prompt');
const off = buildKnowledge({ ...base, smeotContext: false });
console.assert(!off.track1.includes('25 N'), 'SMEOT block removed when context is off');

console.assert(!imageAllowed('Dr. Dart menu screen with buttons'), 'screen images blocked');
console.assert(imageAllowed('curved joint path versus straight line path'), 'concept images allowed');

const md = await runPipeline({ ...base, material: 'practical_assignment' });
console.log('markdown:', md.doc.length, 'chars, review markers:', md.reviewMarkers.length, 'images:', Object.keys(md.images).length);
fs.writeFileSync(path.join(out, 'smoke_test.docx'), await toDocx({ doc: md.doc, images: md.images, identity: id, docType: 'Practical assignment', week: 2, language: 'en' }));

const sl = await runPipeline({ ...base, material: 'slides' });
console.log('slides:', sl.doc.slides.length, 'images:', Object.keys(sl.images).length);
fs.writeFileSync(path.join(out, 'smoke_test.pptx'), await toPptx({ doc: sl.doc, images: sl.images, identity: id, week: 2, language: 'en' }));
console.log('OK: output/smoke_test.docx and output/smoke_test.pptx written');

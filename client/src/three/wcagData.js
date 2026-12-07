export const POUR_CLUSTERS = [
  {
    id: 'perceivable',
    number: '1',
    name: 'Perceivable',
    color: '#38bdf8',
    anchor: [-4.4, 2.2, 0.6],
    description:
      'Information and user interface components must be presentable to users in ways they can perceive.',
  },
  {
    id: 'operable',
    number: '2',
    name: 'Operable',
    color: '#2dd4bf',
    anchor: [4.4, 2.2, 0.6],
    description:
      'User interface components and navigation must be operable by keyboard, switch devices, and voice.',
  },
  {
    id: 'understandable',
    number: '3',
    name: 'Understandable',
    color: '#a78bfa',
    anchor: [-4.4, -2.2, -0.6],
    description:
      'Information and the operation of the user interface must be predictable and clear.',
  },
  {
    id: 'robust',
    number: '4',
    name: 'Robust',
    color: '#f472b6',
    anchor: [4.4, -2.2, -0.6],
    description:
      'Content must be robust enough to be interpreted reliably by assistive technologies.',
  },
];

const RAW_CRITERIA = [
  // 1. Perceivable
  { id: '1.1.1', title: 'Non-text Content', level: 'A', principle: 'perceivable', rules: ['image-alt', 'input-image-alt', 'area-alt'], impact: 'Screen-reader users miss visual information when alt text is omitted.' },
  { id: '1.2.1', title: 'Audio-only and Video-only', level: 'A', principle: 'perceivable', rules: ['audio-caption'], impact: 'Deaf or blind users need transcripts or audio descriptions.' },
  { id: '1.2.2', title: 'Captions (Prerecorded)', level: 'A', principle: 'perceivable', rules: ['video-caption'], impact: 'Synchronized captions allow deaf users to follow spoken audio.' },
  { id: '1.2.3', title: 'Audio Description or Media Alternative', level: 'A', principle: 'perceivable', rules: ['video-description'], impact: 'Blind users miss visual cues in prerecorded video.' },
  { id: '1.2.4', title: 'Captions (Live)', level: 'AA', principle: 'perceivable', rules: ['live-captions'], impact: 'Real-time captions make live broadcasts accessible.' },
  { id: '1.2.5', title: 'Audio Description (Prerecorded)', level: 'AA', principle: 'perceivable', rules: ['audio-description'], impact: 'Provides narrated descriptions of key on-screen visual actions.' },
  { id: '1.3.1', title: 'Info and Relationships', level: 'A', principle: 'perceivable', rules: ['label', 'heading-order', 'definition-list', 'list', 'td-headers-attr'], impact: 'Programmatic structure ensures screen readers announce forms, headings, and tables accurately.' },
  { id: '1.3.2', title: 'Meaningful Sequence', level: 'A', principle: 'perceivable', rules: ['tabindex', 'reading-order'], impact: 'DOM order must match visual reading sequence.' },
  { id: '1.3.3', title: 'Sensory Characteristics', level: 'A', principle: 'perceivable', rules: ['sensory-cue'], impact: 'Instructions must not rely solely on shape, color, or position.' },
  { id: '1.3.4', title: 'Orientation', level: 'AA', principle: 'perceivable', rules: ['orientation-lock'], impact: 'Pages must support both portrait and landscape mounting.' },
  { id: '1.3.5', title: 'Identify Input Purpose', level: 'AA', principle: 'perceivable', rules: ['autocomplete-valid'], impact: 'Autocomplete attributes help cognitive and motor-impaired users fill forms.' },
  { id: '1.4.1', title: 'Use of Color', level: 'A', principle: 'perceivable', rules: ['link-in-text-block'], impact: 'Color-blind users require non-color cues like underlines or icons.' },
  { id: '1.4.2', title: 'Audio Control', level: 'A', principle: 'perceivable', rules: ['no-autoplay-audio'], impact: 'Auto-playing sound interferes with screen-reader speech output.' },
  { id: '1.4.3', title: 'Contrast (Minimum)', level: 'AA', principle: 'perceivable', rules: ['color-contrast'], impact: 'Low-vision users require >= 4.5:1 text contrast (3:1 for large text).' },
  { id: '1.4.4', title: 'Resize Text', level: 'AA', principle: 'perceivable', rules: ['meta-viewport'], impact: 'Preventing pinch zoom locks out low-vision readers.' },
  { id: '1.4.5', title: 'Images of Text', level: 'AA', principle: 'perceivable', rules: ['images-of-text'], impact: 'Real styled text scales cleanly without pixelation.' },
  { id: '1.4.10', title: 'Reflow', level: 'AA', principle: 'perceivable', rules: ['reflow-scroll'], impact: 'Content must reflow at 320px width without two-dimensional scrolling.' },
  { id: '1.4.11', title: 'Non-text Contrast', level: 'AA', principle: 'perceivable', rules: ['ui-contrast'], impact: 'Interactive controls and icons require >= 3:1 contrast against backgrounds.' },
  { id: '1.4.12', title: 'Text Spacing', level: 'AA', principle: 'perceivable', rules: ['text-spacing'], impact: 'Dyslexic and low-vision users override line height and letter spacing.' },
  { id: '1.4.13', title: 'Content on Hover or Focus', level: 'AA', principle: 'perceivable', rules: ['hover-dismissible'], impact: 'Tooltips and popovers must remain dismissible and hoverable.' },

  // 2. Operable
  { id: '2.1.1', title: 'Keyboard', level: 'A', principle: 'operable', rules: ['keyboard-unreachable', 'scrollable-region-focusable'], impact: 'All interactive functionality must work via keyboard without mouse input.' },
  { id: '2.1.2', title: 'No Keyboard Trap', level: 'A', principle: 'operable', rules: ['keyboard-trap'], impact: 'Focus must always be able to move away using Tab or Escape.' },
  { id: '2.1.4', title: 'Character Key Shortcuts', level: 'A', principle: 'operable', rules: ['single-key-shortcut'], impact: 'Single-key shortcuts can misfire during voice dictation.' },
  { id: '2.2.1', title: 'Timing Adjustable', level: 'A', principle: 'operable', rules: ['meta-refresh'], impact: 'Users need options to turn off, adjust, or extend session timeouts.' },
  { id: '2.2.2', title: 'Pause, Stop, Hide', level: 'A', principle: 'operable', rules: ['marquee', 'blink'], impact: 'Moving or blinking content must offer pause controls.' },
  { id: '2.3.1', title: 'Three Flashes or Below Threshold', level: 'A', principle: 'operable', rules: ['flash-safety'], impact: 'Prevents photosensitive seizures caused by rapid flashing.' },
  { id: '2.4.1', title: 'Bypass Blocks', level: 'A', principle: 'operable', rules: ['bypass', 'skip-link', 'region', 'landmark-one-main'], impact: 'Skip links and landmarks let keyboard users jump past repeated headers.' },
  { id: '2.4.2', title: 'Page Titled', level: 'A', principle: 'operable', rules: ['document-title'], impact: 'Descriptive page titles identify tab and screen-reader context immediately.' },
  { id: '2.4.3', title: 'Focus Order', level: 'A', principle: 'operable', rules: ['focus-order-semantics'], impact: 'Tab navigation order must preserve logical meaning and operability.' },
  { id: '2.4.4', title: 'Link Purpose (In Context)', level: 'A', principle: 'operable', rules: ['link-name'], impact: 'Specific link text eliminates ambiguous "Click here" navigation lists.' },
  { id: '2.4.5', title: 'Multiple Ways', level: 'AA', principle: 'operable', rules: ['multiple-ways'], impact: 'Providing search, nav, and sitemap helps users find content.' },
  { id: '2.4.6', title: 'Headings and Labels', level: 'AA', principle: 'operable', rules: ['empty-heading', 'select-name'], impact: 'Clear headings and labels describe section topics and form purpose.' },
  { id: '2.4.7', title: 'Focus Visible', level: 'AA', principle: 'operable', rules: ['focus-visible-missing'], impact: 'Visible focus outlines prevent sighted keyboard users from losing position.' },
  { id: '2.4.11', title: 'Focus Not Obscured (Minimum)', level: 'AA', principle: 'operable', rules: ['focus-obscured'], impact: 'Sticky headers or modals must not cover the currently focused control.' },
  { id: '2.5.1', title: 'Pointer Gestures', level: 'A', principle: 'operable', rules: ['pointer-gestures'], impact: 'Multipoint gestures must offer simple single-pointer alternatives.' },
  { id: '2.5.2', title: 'Pointer Cancellation', level: 'A', principle: 'operable', rules: ['pointer-cancellation'], impact: 'Actions should complete on up-event so accidental presses can cancel.' },
  { id: '2.5.3', title: 'Label in Name', level: 'A', principle: 'operable', rules: ['label-content-name-mismatch'], impact: 'Accessible names must contain the visible text label for voice-control users.' },
  { id: '2.5.4', title: 'Motion Actuation', level: 'A', principle: 'operable', rules: ['motion-actuation'], impact: 'Device shake/tilt actions need standard UI button equivalents.' },
  { id: '2.5.7', title: 'Dragging Movements', level: 'AA', principle: 'operable', rules: ['dragging-alternative'], impact: 'Drag-and-drop interactions must also support single-pointer clicks.' },
  { id: '2.5.8', title: 'Target Size (Minimum)', level: 'AA', principle: 'operable', rules: ['target-size'], impact: 'Interactive touch/pointer targets should measure at least 24x24 CSS px.' },

  // 3. Understandable
  { id: '3.1.1', title: 'Language of Page', level: 'A', principle: 'understandable', rules: ['html-has-lang', 'html-lang-valid'], impact: 'Screen readers load the proper phonetic pronunciation dictionary from html[lang].' },
  { id: '3.1.2', title: 'Language of Parts', level: 'AA', principle: 'understandable', rules: ['valid-lang'], impact: 'Foreign-language passages need inline lang attributes.' },
  { id: '3.2.1', title: 'On Focus', level: 'A', principle: 'understandable', rules: ['on-focus-change'], impact: 'Focusing an input must not unexpectedly submit or navigate away.' },
  { id: '3.2.2', title: 'On Input', level: 'A', principle: 'understandable', rules: ['on-input-change'], impact: 'Changing a select or checkbox must not unexpectedly change context.' },
  { id: '3.2.3', title: 'Consistent Navigation', level: 'AA', principle: 'understandable', rules: ['consistent-navigation'], impact: 'Navigation menus stay in predictable order across site pages.' },
  { id: '3.2.4', title: 'Consistent Identification', level: 'AA', principle: 'understandable', rules: ['consistent-identification'], impact: 'Controls with identical function share consistent labels.' },
  { id: '3.2.6', title: 'Consistent Help', level: 'AA', principle: 'understandable', rules: ['consistent-help'], impact: 'Help links appear in the same relative location across pages.' },
  { id: '3.3.1', title: 'Error Identification', level: 'A', principle: 'understandable', rules: ['error-identification'], impact: 'Form errors must clearly describe what field failed in text.' },
  { id: '3.3.2', title: 'Labels or Instructions', level: 'A', principle: 'understandable', rules: ['form-field-multiple-labels'], impact: 'Required inputs need clear visible labels and format hints.' },
  { id: '3.3.3', title: 'Error Suggestion', level: 'AA', principle: 'understandable', rules: ['error-suggestion'], impact: 'Error messages should guide the user on how to correct invalid input.' },
  { id: '3.3.4', title: 'Error Prevention (Legal, Financial, Data)', level: 'AA', principle: 'understandable', rules: ['error-prevention'], impact: 'Financial or irreversible submissions require review/confirmation.' },
  { id: '3.3.7', title: 'Redundant Entry', level: 'AA', principle: 'understandable', rules: ['redundant-entry'], impact: 'Users should not have to re-type information already entered in a flow.' },
  { id: '3.3.8', title: 'Accessible Authentication (Minimum)', level: 'AA', principle: 'understandable', rules: ['accessible-auth'], impact: 'Login flows must allow password managers and avoid cognitive puzzles.' },

  // 4. Robust
  { id: '4.1.2', title: 'Name, Role, Value', level: 'A', principle: 'robust', rules: ['button-name', 'frame-title', 'aria-required-attr', 'aria-roles', 'aria-valid-attr', 'duplicate-id-aria'], impact: 'Custom buttons, frames, and ARIA widgets must expose valid name, role, and state.' },
  { id: '4.1.3', title: 'Status Messages', level: 'AA', principle: 'robust', rules: ['aria-live-status'], impact: 'Dynamic status updates must use ARIA live regions without stealing focus.' },
];

function computeClusterPositions() {
  const clusterGroups = new Map();
  for (const cluster of POUR_CLUSTERS) {
    clusterGroups.set(cluster.id, []);
  }
  for (const item of RAW_CRITERIA) {
    clusterGroups.get(item.principle).push(item);
  }

  const nodes = [];
  const links = [];

  // Root hub node
  nodes.push({
    id: 'wcag-2.2',
    title: 'WCAG 2.2 AA',
    level: 'Root',
    principle: 'root',
    color: '#e2e8f0',
    position: [0, 0, 0],
    radius: 0.42,
    rules: [],
    impact: 'Root accessibility graph connecting all four POUR principles.',
  });

  for (const cluster of POUR_CLUSTERS) {
    const principleId = `principle-${cluster.id}`;
    nodes.push({
      id: principleId,
      title: `${cluster.number}. ${cluster.name}`,
      level: 'Principle',
      principle: cluster.id,
      color: cluster.color,
      position: cluster.anchor,
      radius: 0.34,
      rules: [],
      impact: cluster.description,
    });
    links.push({ from: 'wcag-2.2', to: principleId, color: cluster.color });

    const items = clusterGroups.get(cluster.id) || [];
    items.forEach((item, index) => {
      const goldenAngle = index * 2.39996323;
      const spreadRadius = 1.45 + (index / Math.max(1, items.length)) * 2.15;
      const verticalSpread = ((index % 5) - 2) * 0.45;
      const x = cluster.anchor[0] + Math.cos(goldenAngle) * spreadRadius;
      const y = cluster.anchor[1] + verticalSpread;
      const z = cluster.anchor[2] + Math.sin(goldenAngle) * spreadRadius;

      nodes.push({
        ...item,
        color: cluster.color,
        position: [
          Math.round(x * 100) / 100,
          Math.round(y * 100) / 100,
          Math.round(z * 100) / 100,
        ],
        radius: item.level === 'A' ? 0.19 : 0.16,
      });

      links.push({ from: principleId, to: item.id, color: cluster.color });
    });
  }

  // Cross-principle semantic links
  const crossPairs = [
    ['1.1.1', '2.4.4'],
    ['1.3.1', '4.1.2'],
    ['2.1.1', '2.4.7'],
    ['2.4.6', '3.3.2'],
    ['1.4.3', '1.4.11'],
    ['3.1.1', '4.1.2'],
  ];
  for (const [a, b] of crossPairs) {
    links.push({ from: a, to: b, color: '#64748b', cross: true });
  }

  return { nodes, links };
}

const GRAPH = computeClusterPositions();

export const WCAG_NODES = GRAPH.nodes;
export const WCAG_LINKS = GRAPH.links;

// Acme enquiry motion: decorative drawings for the enquiry aside. Follows the
// form's 'enquiry:state' events only. Static state lives in data attributes
// (styled by enquiry-motion.css); short gestures use the Web Animations API
// and run only after an event. No timers, loops, form reads, focus or scroll.

const STEPS = 3;
const PHASES = new Set(['editing', 'saving', 'saved', 'error']);
const FRAME_SLACK = 12;
const EASE_OUT = 'cubic-bezier(.22, .7, .2, 1)';
const EASE_IN_OUT = 'cubic-bezier(.45, 0, .25, 1)';

const reducedMotion = typeof window.matchMedia === 'function'
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;
const instances = new Set();
const mounted = new WeakSet();

const turn = (degrees) => ({ transform: `rotate(${degrees}deg)` });

const FLOWER = [0, 60, 120, 180, 240, 300]
  .map((angle) => `<ellipse class="em-f-petal em-ol-s" cy="-6.2" rx="3.7" ry="6.2" transform="rotate(${angle})"/>`)
  .join('') + '<circle class="em-f-pollen em-ol-s" r="2.8"/>';

// Pivots set in CSS are in each element's own coordinates. The plumbing scene
// sits inside translate(8 0), so its pivots are 8 units left of where they draw.
const PLUMBING_SVG = `
<svg class="em-art" viewBox="0 0 360 260" aria-hidden="true" focusable="false">
  <rect class="em-f-wall" width="360" height="213"/>
  <path class="em-dt em-grout" d="M46 0V212M92 0V212M138 0V212M184 0V212M230 0V212M276 0V212M322 0V212M0 30H360M0 76H360M0 122H360M0 168H360"/>
  <rect class="em-f-ledge" y="212" width="360" height="21"/>
  <rect class="em-f-ledge-front" y="233" width="360" height="27"/>
  <path class="em-ledge-line" d="M0 212.6H360M0 233H360"/>
  <g transform="translate(8 0)">
    <g class="em-card">
      <path class="em-f-ink em-o06" d="M196 57L203 60V212.6H196Z"/>
      <rect class="em-f-card em-ol" x="38" y="52" width="158" height="160.6" rx="3"/>
      <rect class="em-f-accent" x="54" y="69" width="54" height="7" rx="3.5"/>
      <rect class="em-dt em-f-ink em-o22" x="54" y="82" width="78" height="4" rx="2"/>
      <path class="em-dt em-rule" d="M54 99H180"/>
      <path class="em-route" d="M60 128H114V180H172"/>
      <g class="em-seg em-seg-1" data-em-item="1">
        <rect class="em-f-accent em-ol" x="65" y="123" width="44" height="10"/>
        <path class="em-dt em-shine" d="M68 125.8H106"/>
      </g>
      <g class="em-seg em-seg-2" data-em-item="2">
        <rect class="em-f-accent em-ol" x="109" y="133" width="10" height="42"/>
        <path class="em-dt em-shine" d="M111.8 136V172"/>
      </g>
      <g class="em-seg em-seg-3" data-em-item="3">
        <rect class="em-f-accent em-ol" x="119" y="175" width="48" height="10"/>
        <path class="em-dt em-shine" d="M122 177.8H164"/>
      </g>
      <g class="em-nut em-nut-0" data-em-nut="0">
        <rect class="em-f-chrome em-ol" x="52.5" y="120.5" width="15" height="15" rx="4"/>
        <circle class="em-dt em-f-ink em-o30" cx="60" cy="128" r="2"/>
      </g>
      <g class="em-nut em-nut-1" data-em-nut="1">
        <rect class="em-f-chrome em-ol" x="106.5" y="120.5" width="15" height="15" rx="4"/>
        <circle class="em-dt em-f-ink em-o30" cx="114" cy="128" r="2"/>
      </g>
      <g class="em-nut em-nut-2" data-em-nut="2">
        <rect class="em-f-chrome em-ol" x="106.5" y="172.5" width="15" height="15" rx="4"/>
        <circle class="em-dt em-f-ink em-o30" cx="114" cy="180" r="2"/>
      </g>
      <g class="em-nut em-nut-3" data-em-nut="3">
        <rect class="em-f-chrome em-ol" x="164.5" y="172.5" width="15" height="15" rx="4"/>
        <circle class="em-dt em-f-ink em-o30" cx="172" cy="180" r="2"/>
      </g>
      <g class="em-badge" data-em-part="badge">
        <circle class="em-badge-slot" cx="174" cy="77" r="13"/>
        <circle class="em-badge-disc" cx="174" cy="77" r="13"/>
        <path class="em-tick" data-em-part="tick" d="M167.6 77.6L172 82L180.6 72.8"/>
      </g>
    </g>
    <g class="em-person">
      <ellipse class="em-f-ink em-o10" cx="276" cy="221.4" rx="28" ry="3.2"/>
      <path class="em-f-boot em-ol" d="M259.2 207.8H273.4C274.4 211 274.9 214.4 274.7 217.8H256.7C256.5 214.4 257.6 211 259.2 207.8Z"/>
      <path class="em-f-boot em-ol" d="M278.6 207.8H292.8C294.4 211 295.5 214.4 295.3 217.8H277.3C277.1 214.4 277.6 211 278.6 207.8Z"/>
      <rect class="em-f-sole em-ol" x="256" y="217.2" width="19" height="3.8" rx="1.4"/>
      <rect class="em-f-sole em-ol" x="277" y="217.2" width="19" height="3.8" rx="1.4"/>
      <path class="em-f-skin em-ol" d="M272 77.6L271.6 88.8H280.4L280 76.8Z"/>
      <path class="em-dt em-f-skin-shade" d="M272.3 80H279.8L279.9 83.4H272.2Z"/>
      <path class="em-f-shirt em-ol" d="M272 86.4C267.4 87.6 261.8 88.8 258.6 90.6C256.6 92 256.4 96 258.6 100.6L261 126.4H291L293.4 100.6C295.6 96 295.4 92 293.4 90.6C290.2 88.8 284.6 87.6 280 86.4Z"/>
      <path class="em-f-skin" d="M272.6 86.9L276 93.2L279.4 86.9Z"/>
      <path class="em-f-shirt em-ol-s" d="M272.1 86.2L270.6 92.6L275.8 90.6Z"/>
      <path class="em-f-shirt em-ol-s" d="M279.9 86.2L281.4 92.6L276.2 90.6Z"/>
      <path class="em-f-accent em-ol" d="M260.6 122H291.4C293.6 127 295.2 133 295.6 140L294.2 180L292.6 208.6H278.2L277 147.6C276.6 146.2 275.4 146.2 275 147.6L273.8 208.6H259.4L257.8 180L256.4 140C256.8 133 258.4 127 260.6 122Z"/>
      <path class="em-dt em-f-ink em-o12" d="M290.6 141.6L295.6 140L294.2 180L292.6 208.6H289.2L290.4 180ZM270.2 150.4L275 147.6L273.8 208.6H270.2L270.6 180Z"/>
      <path class="em-dt em-f-paper em-o22" d="M258.9 202.4H274.2L274 208.8H259.3ZM277.9 202.4H293.1L292.7 208.8H278.1Z"/>
      <path class="em-dt em-seam" d="M259 202.4H274.2M277.9 202.4H293.1M262 182Q265.6 183.6 269 182.4M282.6 182.4Q286 183.6 289.4 182M259.6 131.2Q264.4 134.4 264 140.6M292.4 131.2Q287.6 134.4 288 140.6"/>
      <path class="em-f-accent em-ol-s" d="M264 101.6Q276 99.8 288 101.6L289 127.8H263Z"/>
      <path class="em-dt em-seam" d="M261.4 127.8H290.6"/>
      <rect class="em-dt em-seam" x="270.4" y="107" width="11.2" height="9" rx="1.2"/>
      <path class="em-f-accent em-ol-s" d="M264.2 102.6L261.4 89.4L265.8 88.4L268.4 102Z"/>
      <path class="em-f-accent em-ol-s" d="M287.8 102.6L290.6 89.4L286.2 88.4L283.6 102Z"/>
      <circle class="em-dt em-f-brass em-ol-s" cx="266.2" cy="102.8" r="1.9"/>
      <circle class="em-dt em-f-brass em-ol-s" cx="285.8" cy="102.8" r="1.9"/>
      <path class="em-f-skin em-ol" d="M300.8 108L301.4 122.4C302 130 302.8 140 302.5 147.6C303.4 152 303.4 157.2 302 160.4C300.8 163.2 297.4 163.2 295.8 160.6C293.8 157.2 293.4 152 294.5 148C293.2 140 291.6 130 291.4 122.4L290.6 108Z"/>
      <path class="em-dt em-f-skin em-ol-s" d="M295.2 149.4C292.8 151.2 292.4 154.8 294 157C294.8 158 296 157.6 296.2 156.4Z"/>
      <path class="em-f-shirt em-ol" d="M293.6 89.8C297.4 90.2 300.2 93.4 300.6 98L301.2 109.8L289.6 110.6L289.4 99.6C289.4 95 290.6 91.4 293.6 89.8Z"/>
      <path class="em-f-shirt em-ol-s" d="M301.5 105.8L289.3 106.6L289.6 111.4L301.8 110.6Z"/>
      <g class="em-arm" data-em-part="arm">
        <g class="em-forearm" data-em-part="forearm">
          <rect class="em-f-chrome em-ol-s" x="251.2" y="150" width="4.8" height="32" rx="2.4"/>
          <path class="em-f-chrome em-ol-s" d="M256.4 192.4A6.6 6.6 0 1 0 250.8 192.4L250.8 186A2.8 2.8 0 0 1 256.4 186Z"/>
          <path class="em-dt em-shine" d="M252.8 162V178"/>
          <path class="em-f-skin em-ol" d="M250.6 122.4C250 130 249.2 140 249.4 147.4C247.6 149.4 247.6 156.6 249.6 158.8C251.2 160.4 256 160.4 257.8 158.8C259.8 156.8 259.8 150.6 258 148C258.9 140 260.4 130 260.6 122.4A5 5 0 0 0 250.6 122.4Z"/>
          <path class="em-dt em-seam" d="M249.8 151.6H254.8M249.6 155.4H254.4M256 148.6C258.6 149 259.6 151.6 258.4 153.8"/>
        </g>
        <path class="em-f-skin" d="M251.2 108L250.6 122.4A5 5 0 0 0 260.6 122.4L261.4 108Z"/>
        <path class="em-ol" fill="none" d="M251.2 108L250.6 122.4M261.4 108L260.6 122.4"/>
        <path class="em-f-shirt em-ol" d="M258.4 89.8C254.6 90.2 251.8 93.4 251.4 98L250.8 109.8L262.4 110.6L262.6 99.6C262.6 95 261.4 91.4 258.4 89.8Z"/>
        <path class="em-f-shirt em-ol-s" d="M250.5 105.8L262.7 106.6L262.4 111.4L250.2 110.6Z"/>
      </g>
      <g class="em-head-pose">
        <g class="em-head" data-em-part="head">
          <path class="em-f-skin em-ol" d="M276 56.8C270 56.8 266 60.6 265.8 66.4C264.6 68.6 263.4 70.6 263.6 71.8C263.8 72.8 264.8 73.2 265.6 73.2C265.6 75.4 266 77.2 267 78.6C268.6 80.8 271.6 81.6 274.6 81.4C279.4 81 283.2 78.6 285.6 74.4C287.2 71 287.4 66.6 286.4 63C285 59 281 56.8 276 56.8Z"/>
          <path class="em-f-hair em-ol" d="M265.6 65.4C264.4 59.8 268.2 54.6 275.4 54.2C282.6 53.8 288.4 58.2 288.2 65.4C288 69.8 286.8 72.6 285.2 74.4C284.4 71.6 283.4 69.6 282 68.6C281.8 65 279.8 62.4 276.8 61.8C272.6 61 268.4 62.6 265.6 65.4Z"/>
          <ellipse class="em-f-skin em-ol-s" cx="282.6" cy="71" rx="2.5" ry="3.7"/>
          <path class="em-dt em-ear" d="M282.2 69.2C283.6 69.6 283.8 72 282.4 72.8"/>
          <ellipse class="em-dt em-f-ink" cx="274.4" cy="69.8" rx="1.15" ry="1.6"/>
          <ellipse class="em-dt em-f-ink" cx="268.2" cy="69.6" rx="1" ry="1.5"/>
          <path class="em-dt em-brow" d="M272 66.7Q274.5 65.6 277 66.8M266.8 67Q268.3 66.1 270 66.6"/>
          <path class="em-dt em-mouth" d="M268.2 76.6Q270 77.5 272 76.9"/>
        </g>
      </g>
    </g>
  </g>
  <rect class="em-border" x=".5" y=".5" width="359" height="259" vector-effect="non-scaling-stroke"/>
</svg>`;

const PHOTOGRAPHY_SVG = `
<svg class="em-art" viewBox="0 0 360 260" aria-hidden="true" focusable="false">
  <rect class="em-f-wall" width="360" height="198"/>
  <path class="em-f-light" d="M168 0H206L292 198H254ZM218 0H238L324 198H304Z"/>
  <rect class="em-f-floor" y="198" width="360" height="62"/>
  <path class="em-floor-line" d="M0 198.5H360"/>
  <path class="em-line" d="M14 23Q102 31 190 23"/>
  <circle class="em-dt em-f-ink" cx="14" cy="23" r="1.6"/>
  <circle class="em-dt em-f-ink" cx="190" cy="23" r="1.6"/>
  <g class="em-print em-pivot-1" data-em-item="1">
    <g class="em-swing em-pivot-1" data-em-swing="1">
      <rect class="em-f-print em-ol-s" x="28" y="28" width="40" height="32" rx="1"/>
      <g class="em-print-art">
        <rect class="em-f-print-wall" x="31" y="31" width="34" height="24"/>
        <rect class="em-f-print-floor" x="31" y="47" width="34" height="8"/>
        <path class="em-dt em-print-stem" d="M42 43.4V38.8"/>
        <circle class="em-dt em-f-petal" cx="42" cy="37.8" r="1.9"/>
        <path class="em-f-vase" d="M39.6 43.4H44.4L44 44.8C46.4 45.8 47 48.2 46.2 50C45.6 51.2 44.2 51.8 42 51.8C39.8 51.8 38.4 51.2 37.8 50C37 48.2 37.6 45.8 40 44.8Z"/>
      </g>
    </g>
  </g>
  <g class="em-print em-pivot-2" data-em-item="2">
    <g class="em-swing em-pivot-2" data-em-swing="2">
      <rect class="em-f-print em-ol-s" x="82" y="29.5" width="40" height="32" rx="1"/>
      <g class="em-print-art">
        <rect class="em-f-print-rust" x="85" y="32.5" width="34" height="24"/>
        <path class="em-print-stem" d="M107.6 48.4Q106 53 103.6 56.5"/>
        <g transform="translate(107.6 44.4)">
          <circle class="em-f-petal" cy="-3.6" r="3.2"/>
          <circle class="em-f-petal" cx="3.4" cy="-1.1" r="3.2"/>
          <circle class="em-f-petal" cx="2.1" cy="2.9" r="3.2"/>
          <circle class="em-f-petal" cx="-2.1" cy="2.9" r="3.2"/>
          <circle class="em-f-petal" cx="-3.4" cy="-1.1" r="3.2"/>
          <circle class="em-f-pollen" r="2"/>
        </g>
      </g>
    </g>
  </g>
  <g class="em-print em-pivot-3" data-em-item="3">
    <g class="em-swing em-pivot-3" data-em-swing="3">
      <rect class="em-f-print em-ol-s" x="136" y="28" width="40" height="32" rx="1"/>
      <g class="em-print-art">
        <rect class="em-f-print-wall" x="139" y="31" width="34" height="24"/>
        <path class="em-f-print-light" d="M150 31H158L166 55H158Z"/>
        <rect class="em-f-print-floor" x="139" y="48" width="34" height="7"/>
        <path class="em-f-vase" d="M159.6 44.4H164.4L164 45.8C166.4 46.8 167 49.2 166.2 51C165.6 52.2 164.2 52.8 162 52.8C159.8 52.8 158.4 52.2 157.8 51C157 49.2 157.6 46.8 160 45.8Z"/>
      </g>
    </g>
  </g>
  <rect class="em-f-peg em-ol-s" x="46" y="21.5" width="4" height="9" rx="1"/>
  <rect class="em-f-peg em-ol-s" x="100" y="23" width="4" height="9" rx="1"/>
  <rect class="em-f-peg em-ol-s" x="154" y="21.5" width="4" height="9" rx="1"/>
  <g class="em-rig">
    <ellipse class="em-f-ink em-o08" cx="98" cy="237.5" rx="46" ry="3.6"/>
    <path class="em-leg em-leg-back" d="M99 150L104 224"/>
    <path class="em-leg" d="M96 150L60 236M100 150L136 236"/>
    <path class="em-dt em-leg-lock" d="M77.6 193.9L75 200.1M118.4 193.9L121 200.1"/>
    <path class="em-dt em-handle" d="M89 133L66 142"/>
    <rect class="em-f-ink" x="91" y="146" width="14" height="7" rx="2"/>
    <rect class="em-f-ink" x="95" y="134" width="6" height="14" rx="1"/>
    <rect class="em-f-ink" x="88" y="128.5" width="20" height="7" rx="2"/>
    <g class="em-shutter" data-em-part="shutter">
      <rect class="em-f-cam2" x="108" y="93" width="8" height="4.8" rx="1.4"/>
    </g>
    <rect class="em-dt em-f-cam2" x="67" y="93.6" width="7" height="4" rx="1"/>
    <path class="em-f-ink" d="M78 97.5L83 88.6Q83.8 87.4 85.4 87.4H98.6Q100.2 87.4 101 88.6L106 97.5Z"/>
    <rect class="em-f-ink" x="62" y="97" width="58" height="32" rx="5"/>
    <rect class="em-f-cam2" x="64" y="98.6" width="54" height="3.6" rx="1.8"/>
    <path class="em-dt em-cam-edge" d="M66.4 106V124"/>
    <rect class="em-f-cam2" x="119" y="99" width="4.6" height="28" rx="1.2"/>
    <rect class="em-f-cam3" x="123" y="101" width="30" height="24" rx="2.5"/>
    <rect class="em-f-cam4" x="131" y="99.6" width="12" height="26.8" rx="2"/>
    <path class="em-ring" data-em-part="ring" d="M137 101.8V124.2"/>
    <ellipse class="em-f-glass" cx="153.2" cy="113" rx="2.4" ry="11"/>
    <ellipse class="em-dt em-f-accent" cx="153.6" cy="108" rx=".9" ry="3"/>
  </g>
  <g class="em-still">
    <ellipse class="em-f-ink em-o10" cx="272" cy="236" rx="33" ry="4"/>
    <path class="em-stem" d="M268 176C264 158 256 144 251.5 132M272 176C273 154 275 128 276 110M276 176C283 160 292 146 297.5 136"/>
    <path class="em-dt em-f-leaf em-ol-s" d="M273.6 150C279 145 284 145 286 147C282 151 277 152 273.6 150Z"/>
    <path class="em-f-vase em-ol" d="M259 166H285L283 171C281 173 281 176 282 179C296 184 301 196 300 206C299 221 290 233 280 235H264C254 233 245 221 244 206C243 196 248 184 262 179C263 176 263 173 261 171Z"/>
    <path class="em-f-ink em-o14" d="M285.6 181.4C295.6 186.8 300.8 196.6 300 206C299 221 290 233 280 235H276C285.4 231 291.6 220.6 292 206C292.4 196 289.4 187.6 283 181.6Z"/>
    <ellipse class="em-f-vase-deep" cx="272" cy="167.4" rx="11.4" ry="1.7"/>
    <path class="em-dt em-vase-shine" d="M252.4 197C250.4 205 251.2 215 255.8 223"/>
    <g transform="translate(251.5 128) rotate(10)">${FLOWER}</g>
    <g transform="translate(276 106) rotate(-8)">${FLOWER}</g>
    <g transform="translate(297.5 133) rotate(22)">${FLOWER}</g>
  </g>
  <g class="em-frame" data-em-part="frame">
    <g class="em-corner em-corner-tl"><path class="em-bracket" d="M226 101V86H241"/></g>
    <g class="em-corner em-corner-bl"><path class="em-bracket" d="M226 229V244H241"/></g>
    <g class="em-corner em-corner-br"><path class="em-bracket" d="M307 244H322V229"/></g>
    <g class="em-corner em-corner-tr">
      <path class="em-bracket" d="M307 86H322V101"/>
      <g class="em-badge" data-em-part="badge">
        <circle class="em-badge-disc" cx="322" cy="86" r="11.5"/>
        <path class="em-tick" data-em-part="tick" d="M316.4 86.4L320.2 90.2L327.6 82.2"/>
      </g>
    </g>
  </g>
  <rect class="em-border" x=".5" y=".5" width="359" height="259" vector-effect="non-scaling-stroke"/>
</svg>`;

const SCENES = {
  plumbing: { markup: PLUMBING_SVG, choice: plumbingChoice, place: plumbingPlace, saved: plumbingSaved },
  photography: { markup: PHOTOGRAPHY_SVG, choice: photographyChoice, place: photographyPlace, saved: photographySaved },
};

function sceneFor(business) {
  return Object.prototype.hasOwnProperty.call(SCENES, business) ? SCENES[business] : null;
}

class EnquiryMotion {
  constructor(root, business) {
    this.root = root;
    this.business = business;
    this.scene = SCENES[business];
    this.state = { step: 1, phase: 'editing', values: {}, summary: [], reference: '' };
    this.progress = { placed: 0, active: 1, stage: 0 };
    this.choicesByStep = new Map();
    this.savedReferences = new Set();
    this.running = new Map();
    this.shell = null;
    this.svg = null;
    this.parts = null;
  }

  mount() {
    const template = document.createElement('template');
    template.innerHTML = this.scene.markup.trim();
    const svg = template.content.firstElementChild;
    if (!svg) return false;
    const shell = document.createElement('div');
    shell.className = 'em-shell';
    shell.dataset.emBusiness = this.business;
    shell.append(svg);
    this.shell = shell;
    this.svg = svg;
    this.parts = collectParts(svg);
    this.render();
    const fallback = Array.from(this.root.children);
    this.root.append(shell);
    for (const node of fallback) node.setAttribute('hidden', '');
    return true;
  }

  update(detail, quiet = false) {
    const previous = this.state;
    const next = readState(detail, previous);
    const choiceMade = this.recordChoices(previous, next);
    const before = this.progress;
    this.state = next;
    this.render();
    const after = this.progress;

    let freshSave = false;
    if (next.phase === 'saved') {
      freshSave = next.reference ? !this.savedReferences.has(next.reference) : previous.phase !== 'saved';
      if (next.reference) this.savedReferences.add(next.reference);
    } else {
      // Success styling never outlives the saved phase.
      this.cancel(this.parts.badge);
      this.cancel(this.parts.tick);
    }

    if (next.phase === 'error' || quiet || !this.canAnimate()) {
      this.stopAll();
      return;
    }
    if (next.phase === 'saved') {
      if (freshSave) this.scene.saved(this);
      return;
    }
    const placedNow = [];
    for (let item = before.placed + 1; item <= after.placed; item += 1) placedNow.push(item);
    if (placedNow.length) this.scene.place(this, placedNow);
    else if (choiceMade) this.scene.choice(this);
  }

  render() {
    const { step, phase } = this.state;
    const complete = phase === 'saving' || phase === 'saved' || (phase === 'error' && step === STEPS);
    const placed = complete ? STEPS : step - 1;
    const active = complete ? 0 : step;
    const stage = active ? Math.min(2, this.choicesOn(active)) : 0;
    this.progress = { placed, active, stage };
    this.shell.dataset.emStep = String(step);
    this.shell.dataset.emPhase = phase;
    this.parts.items.forEach((item, index) => {
      const number = index + 1;
      const state = number <= placed ? 'placed' : number === active ? `ghost-${stage}` : 'pending';
      if (item.getAttribute('data-em-state') !== state) item.setAttribute('data-em-state', state);
    });
    if (this.business === 'photography') {
      const level = placed + stage / 3;
      this.svg.style.setProperty('--em-frame', (FRAME_SLACK * (1 - level / STEPS)).toFixed(2));
    }
  }

  // Remembers which choices were made while on each step, so the active
  // item can firm up with every choice and not only on a step change.
  recordChoices(previous, next) {
    const useValues = hasEntries(previous.values) || hasEntries(next.values);
    const before = choiceMap(previous, useValues);
    const after = choiceMap(next, useValues);
    let made = false;
    for (const key of new Set([...before.keys(), ...after.keys()])) {
      const was = before.get(key) || '';
      const now = after.get(key) || '';
      if (was === now) continue;
      for (const keys of this.choicesByStep.values()) keys.delete(key);
      if (!now) continue;
      if (!this.choicesByStep.has(next.step)) this.choicesByStep.set(next.step, new Set());
      this.choicesByStep.get(next.step).add(key);
      made = true;
    }
    return made;
  }

  choicesOn(step) {
    const keys = this.choicesByStep.get(step);
    return keys ? keys.size : 0;
  }

  canAnimate() {
    return !prefersReducedMotion() && !document.hidden && typeof this.svg.animate === 'function';
  }

  // A delayed gesture holds its first keyframe until it starts, so only an
  // immediate one continues from the pose a running gesture has reached.
  play(element, keyframes, timing) {
    if (!element || typeof element.animate !== 'function') return;
    let frames = keyframes;
    const current = this.running.get(element);
    if (current) {
      if (current.playState === 'running' && !(timing.delay > 0)) frames = [currentPose(element, frames[0]), ...frames.slice(1)];
      current.cancel();
    }
    const animation = element.animate(frames, { fill: 'backwards', ...timing });
    this.running.set(element, animation);
    const release = () => {
      if (this.running.get(element) === animation) this.running.delete(element);
    };
    animation.addEventListener('finish', release);
    animation.addEventListener('cancel', release);
  }

  cancel(element) {
    const animation = element && this.running.get(element);
    if (!animation) return;
    this.running.delete(element);
    animation.cancel();
  }

  stopAll() {
    const animations = Array.from(this.running.values());
    this.running.clear();
    for (const animation of animations) animation.cancel();
  }

  destroy() {
    this.stopAll();
    instances.delete(this);
  }
}

// First keyframe for a restarted gesture: continue from the pose a running
// gesture has reached, so a rapid follow-up never snaps back to rest first.
function currentPose(element, first) {
  const style = getComputedStyle(element);
  const pose = { ...first };
  for (const property of Object.keys(first)) {
    if (property === 'offset' || property === 'easing' || property === 'composite') continue;
    const value = style[property];
    if (value && value !== 'none') pose[property] = value;
  }
  return pose;
}

function collectParts(svg) {
  const one = (name) => svg.querySelector(`[data-em-part="${name}"]`);
  const ordered = (attribute) => Array.from(svg.querySelectorAll(`[${attribute}]`))
    .sort((a, b) => Number(a.getAttribute(attribute)) - Number(b.getAttribute(attribute)));
  return {
    items: ordered('data-em-item'),
    swings: ordered('data-em-swing'),
    nuts: ordered('data-em-nut'),
    head: one('head'),
    arm: one('arm'),
    forearm: one('forearm'),
    badge: one('badge'),
    tick: one('tick'),
    ring: one('ring'),
    shutter: one('shutter'),
    frame: one('frame'),
  };
}

function readState(detail, previous) {
  const step = Number(detail.step);
  return {
    step: Number.isInteger(step) && step >= 1 && step <= STEPS ? step : previous.step,
    phase: PHASES.has(detail.phase) ? detail.phase : previous.phase,
    values: readValues(detail.values),
    summary: readSummary(detail.summary),
    reference: typeof detail.reference === 'string' ? detail.reference.trim().slice(0, 64) : '',
  };
}

function readValues(values) {
  const result = Object.create(null);
  if (!values || typeof values !== 'object' || Array.isArray(values)) return result;
  for (const key of Object.keys(values).slice(0, 24)) {
    const value = values[key];
    if (typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value))) {
      result[key.slice(0, 40)] = String(value).slice(0, 80);
    }
  }
  return result;
}

function readSummary(summary) {
  if (!Array.isArray(summary)) return [];
  const result = [];
  for (const item of summary.slice(0, 5)) {
    if (typeof item !== 'string' && typeof item !== 'number') continue;
    const text = String(item).replace(/\s+/g, ' ').trim().slice(0, 90);
    if (text) result.push(text);
  }
  return result;
}

function hasEntries(values) {
  return Object.keys(values).length > 0;
}

// Choices are keyed by field identifier; the summary text stands in only if
// an event carries no values at all.
function choiceMap(state, useValues) {
  if (useValues) return new Map(Object.entries(state.values));
  return new Map(state.summary.map((text) => [text, text]));
}

function nod(motion, depth, timing) {
  motion.play(motion.parts.head, [
    turn(0),
    { ...turn(-depth), offset: 0.4 },
    { ...turn(depth * 0.25), offset: 0.75 },
    turn(0),
  ], { easing: EASE_IN_OUT, ...timing });
}

function popBadge(motion, delay) {
  motion.play(motion.parts.badge, [
    { transform: 'scale(0.6)', opacity: 0 },
    { transform: 'scale(1.08)', opacity: 1, offset: 0.6 },
    { transform: 'scale(1)', opacity: 1 },
  ], { duration: 280, delay, easing: EASE_OUT });
  motion.play(motion.parts.tick, [
    { strokeDashoffset: 20 },
    { strokeDashoffset: 0 },
  ], { duration: 240, delay: delay + 60, easing: EASE_OUT });
}

function plumbingChoice(motion) {
  nod(motion, 4, { duration: 440 });
  motion.play(motion.parts.arm, [turn(0), { ...turn(4), offset: 0.45 }, turn(0)], { duration: 420, easing: EASE_IN_OUT });
  motion.play(motion.parts.forearm, [turn(0), { ...turn(11), offset: 0.45 }, turn(0)], { duration: 420, easing: EASE_IN_OUT });
}

function plumbingPlace(motion, items) {
  for (const item of items) {
    motion.play(motion.parts.nuts[item], [turn(0), turn(90)], { duration: 360, delay: 140, easing: EASE_OUT });
  }
  nod(motion, 3, { duration: 420 });
}

// The plumber lifts the spanner to the confirmation circle on the job card and ticks
// it: the brief is saved. Nothing here suggests a repair or a visit.
function plumbingSaved(motion) {
  motion.play(motion.parts.arm, [
    { ...turn(0), easing: EASE_OUT },
    { ...turn(47), offset: 0.32, easing: EASE_IN_OUT },
    { ...turn(44), offset: 0.46 },
    { ...turn(45), offset: 0.6, easing: EASE_IN_OUT },
    turn(0),
  ], { duration: 900 });
  motion.play(motion.parts.forearm, [
    { ...turn(0), easing: EASE_OUT },
    { ...turn(60), offset: 0.32, easing: EASE_IN_OUT },
    { ...turn(70), offset: 0.4, easing: EASE_IN_OUT },
    { ...turn(57), offset: 0.5, easing: EASE_IN_OUT },
    { ...turn(63), offset: 0.6, easing: EASE_IN_OUT },
    turn(0),
  ], { duration: 900 });
  popBadge(motion, 340);
  nod(motion, 3, { duration: 340, delay: 560 });
}

function focusPull(motion, delay = 0) {
  motion.play(motion.parts.ring, [
    { strokeDashoffset: 0 },
    { strokeDashoffset: -7.2 },
  ], { duration: 440, delay, easing: EASE_IN_OUT });
}

function photographyChoice(motion) {
  focusPull(motion);
  motion.play(motion.parts.frame, [
    { transform: 'scale(1)' },
    { transform: 'scale(1.025)', offset: 0.45 },
    { transform: 'scale(1)' },
  ], { duration: 460, easing: EASE_IN_OUT });
}

function photographyPlace(motion, items) {
  for (const item of items) {
    motion.play(motion.parts.swings[item - 1], [
      turn(0),
      { ...turn(3), offset: 0.35 },
      { ...turn(-1.2), offset: 0.7 },
      turn(0),
    ], { duration: 480, easing: EASE_IN_OUT });
  }
  focusPull(motion, 60);
}

// One shutter press and one frame settle; no flash and no repeat.
function photographySaved(motion) {
  motion.play(motion.parts.shutter, [
    { transform: 'translateY(0px)' },
    { transform: 'translateY(1.6px)', offset: 0.4 },
    { transform: 'translateY(0px)' },
  ], { duration: 220, easing: EASE_IN_OUT });
  motion.play(motion.parts.frame, [
    { transform: 'scale(1)' },
    { transform: 'scale(0.965)', offset: 0.22 },
    { transform: 'scale(1.012)', offset: 0.62 },
    { transform: 'scale(1)' },
  ], { duration: 560, delay: 120, easing: EASE_IN_OUT });
  popBadge(motion, 360);
}

function prefersReducedMotion() {
  return Boolean(reducedMotion && reducedMotion.matches);
}

function scan() {
  const added = [];
  for (const root of document.querySelectorAll('[data-enquiry-motion]')) {
    if (mounted.has(root)) continue;
    const business = root.getAttribute('data-business');
    if (!sceneFor(business)) continue;
    mounted.add(root);
    if (Array.from(root.children).some((child) => child.classList.contains('em-shell'))) continue;
    const motion = new EnquiryMotion(root, business);
    if (!motion.mount()) continue;
    instances.add(motion);
    added.push(motion);
  }
  return added;
}

function prune() {
  for (const motion of Array.from(instances)) {
    if (!motion.shell.isConnected) motion.destroy();
  }
}

function settleAll() {
  prune();
  for (const motion of instances) motion.stopAll();
}

function onState(event) {
  const detail = event && event.detail;
  if (!detail || typeof detail !== 'object' || !sceneFor(detail.business)) return;
  prune();
  const added = new Set(scan());
  for (const motion of instances) {
    if (motion.business === detail.business) motion.update(detail, added.has(motion));
  }
}

window.addEventListener('enquiry:state', onState);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) settleAll();
});
if (reducedMotion) {
  const onPreference = () => {
    if (reducedMotion.matches) settleAll();
  };
  if (typeof reducedMotion.addEventListener === 'function') reducedMotion.addEventListener('change', onPreference);
  else if (typeof reducedMotion.addListener === 'function') reducedMotion.addListener(onPreference);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => scan(), { once: true });
else scan();

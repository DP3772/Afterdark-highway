// What can be bolted onto your jet or painted on it, what it costs and what it changes. A row: name, pilot level, price, what it changes, a word about it.
// fx: speed, boost, turn, agility and tank are shares (.05 is 5% more), armor is hits.
export const PARTS = {
  wings: { n: 'Wings', opt: [['Standard wings', 1, 0, {}], ['Swept wings', 2, 600, { speed: .06, turn: -.05 }, 'Pulled back for speed'], ['Long wings', 3, 900, { turn: .09, speed: -.03 }, 'More lift in turns'], ['Short wings', 5, 1500, { agility: .14, speed: .02, turn: -.05 }, 'Rolls in a blink']] },
  tail: { n: 'Tail', opt: [['Standard fins', 1, 0, {}], ['Tall fins', 2, 500, { turn: .04 }, 'Steadier in turns'], ['Angled fins', 4, 1100, { speed: .03, agility: .03 }, 'Leaned out, less drag']] },
  nose: { n: 'Front wings', opt: [['None', 1, 0, {}], ['Small front wings', 3, 1000, { turn: .06, agility: .03 }, 'They move when you pull up'], ['Large front wings', 6, 2400, { turn: .11, agility: .07, speed: -.02 }, 'The tightest turns']] },
  tanks: { n: 'Fuel tanks', opt: [['None', 1, 0, {}], ['Belly tank', 2, 700, { tank: .35, speed: -.02 }, 'Longer boost'], ['Wing tanks', 4, 1500, { tank: .75, speed: -.03, agility: -.04 }, 'Much longer boost']] },
  engine: { n: 'Engines', opt: [['Standard engines', 1, 0, {}], ['Race engines', 3, 1500, { boost: .12, speed: .02 }, 'Blue fire'], ['Hot engines', 5, 2600, { boost: .20, speed: .03, tank: -.08 }, 'Green fire'], ['Ace engines', 7, 4200, { boost: .28, speed: .05 }, 'Violet fire']] },
  glass: { n: 'Canopy', opt: [['Clear', 1, 0, {}], ['Gold', 1, 150, {}], ['Smoke', 2, 150, {}], ['Blue', 3, 200, {}], ['Red', 4, 250, {}]] },
  trail: { n: 'Smoke trail', opt: [['Only in hard turns', 1, 0, {}], ['White', 1, 200, {}], ['Red', 2, 250, {}], ['Blue', 2, 250, {}], ['Gold', 4, 400, {}], ['Violet', 6, 600, {}]] },
};
/** what each choice does to the model */
export const LOOKS = {
  wings: [[0, 1, 0], [.34, .96, 0], [-.05, 1.24, .015], [.10, .74, 0]], // moved back per metre outwards, length, lift
  tail: [[1, 0, 0], [1.24, .02, .10], [.94, .42, .08]], // height, lean, moved back
  nose: [null, 'canard1', 'canard2'], tanks: [null, 'tank1', 'tank2'],
  engine: [[1, 1, 1, 0], [.22, .50, 1.5, .85], [.25, 1.35, .40, .85], [.85, .28, 1.5, .85]],
  glass: [[1, 1, 1, 0], [1.05, .62, .12, .8], [.10, .11, .12, .9], [.10, .34, .80, .8], [.80, .09, .06, .8]],
  trail: [null, [1, 1, 1], [1, .10, .07], [.08, .30, 1], [1, .62, .10], [.55, .16, 1]],
  finish: [[1, 0, 0], [1.75, 0, .1], [.42, 0, 0], [.22, .96, .02]], // roughness, metal, added roughness
};
export const FINISH = ['Satin', 'Matte', 'Gloss', 'Chrome'];
/** the painter's shelf: free, like the bikes' paint */
export const TINTS = [['Grey', [.235, .255, .275]], ['Slate', [.105, .118, .135]], ['Black', [.022, .023, .026]], ['White', [.66, .67, .67]], ['Sand', [.40, .30, .175]], ['Olive', [.105, .115, .050]], ['Forest', [.030, .075, .040]], ['Teal', [.020, .150, .160]], ['Sky', [.16, .33, .50]], ['Navy', [.022, .050, .130]], ['Violet', [.130, .045, .270]], ['Pink', [.62, .14, .30]], ['Red', [.42, .030, .024]], ['Orange', [.62, .150, .020]], ['Yellow', [.70, .44, .030]], ['Bronze', [.26, .130, .055]]];
export const AREAS = [['a', 'Main color'], ['b', 'Second color'], ['d', 'Tail tips']];

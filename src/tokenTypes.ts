/**
 * Semantic token types a standard can address in its `highlight` map.
 *
 * A standard file groups words by these type names (see standards/*.json and
 * docs/standard-system.md §5). Each name maps to a TextMate scope via the
 * `semanticTokenScopes` contribution in package.json, so themes colour them.
 *
 * The legend order defines each type's numeric code; `tokenCodes` is derived
 * from it so the two can never drift out of sync.
 */
const tokenTypesLegend = [
    "keyword",   // statement / control-flow keywords
    "type",      // type and collection annotations
    "function",  // builtin / call names
    "constant",  // language constants (NOW, EMPTY, TRUE/FALSE, NULL)
    "operator",  // logical / relational operators (AND, OR, NOT, in)
    "decision",  // decision-question starters (Is, Are, Should, …)
];

const tokenCodes = new Map<string, number>(
    tokenTypesLegend.map((type, index) => [type, index]),
);

const tokenModifiersLegend: string[] = [];

export { tokenCodes, tokenTypesLegend, tokenModifiersLegend };

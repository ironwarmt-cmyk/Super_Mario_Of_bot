window.QA_COURSES=window.QA_COURSES||{};window.QA_COURSES.allergens = {
  tier: "basic",
  title: "Allergens in practice",
  lead: "Allergen map, separation, cleaning, rework and correct management of recipe changes. Allergen safety starts in product design, not on the label.",
  mods: [
    "Allergen map and the 14 groups in Annex II",
    "Separation, cross-contact and cleaning",
    "Rework and product changes",
    "Labels and declarations"
  ],
  lessons: [
    {
      p: [
        "Regulation (EU) No 1169/2011 lists 14 allergen groups that must be emphasised in the list of ingredients when they are an ingredient or processing aid: cereals containing gluten, crustaceans, eggs, fish, peanuts, soybeans, milk, nuts, celery, mustard, sesame, sulphur dioxide and sulphites above 10 mg/kg or 10 mg/l, lupin and molluscs.",
        "An allergen map is a table that shows the presence of each of the 14 groups for every raw material, semi-finished and finished product. It should also include additives, spices, enzymes, processing aids and packaging, because these often introduce an allergen unnoticed.",
        "The map is a living document. Every change of supplier, raw material composition or recipe requires an update and a new assessment of the products containing that ingredient."
      ],
      pitfall: "A map based on the recipe rather than on supplier specifications misses hidden ingredients, e.g. milk in seasonings or mustard in ready-made sauces."
    },
    {
      p: [
        "Cross-contact, i.e. the unintended transfer of an allergen from one product to another, is the most common cause of allergen incidents. It may come from shared lines, tools, containers, dust, spilled ingredients or reused packaging.",
        "Separation covers both physical separation of production and the production schedule: products without allergens are made before products with allergens, and after the change, cleaning verified for the given allergen is carried out.",
        "Allergen cleaning validation confirms that the method can remove a given allergen to a level that is not a hazard. Visual cleanliness is not enough to confirm removal of allergen protein."
      ],
      pitfall: "A line that looks clean may hold allergen residues in places that are hard to reach, e.g. seals, valves or under covers."
    },
    {
      p: [
        "Rework is product that was not sold and is put back into the process, e.g. trimmed ends, a failed batch or surplus. Rework containing an allergen may be used only in a product in which that allergen is already declared and where the recipe allows it.",
        "A product change, e.g. a new flavour or ingredient, needs an assessment: does a new allergen appear, does the label change, do flow and cleaning change, and have documents and specifications been updated before the start.",
        "Every change should have a formal decision and a record. Without it a product may be sold with an outdated label."
      ],
      pitfall: "Adding a new flavour to an existing line without changing the label and without allergen cleaning is an easy way to a complaint or a recall."
    },
    {
      p: [
        "The label must emphasise allergens in the ingredients list, e.g. in bold, by letter size or background colour, in line with Art. 21 of Regulation 1169/2011. For products sold loose, there are rules on giving consumers allergen information in another way.",
        "Statements such as “may contain traces” (precautionary allergen labelling) do not replace good practice and cannot be used as protection against production errors. They are used only when a risk remains after all controls have been implemented.",
        "Before approval, a label is compared with the specification and the allergen map. Differences must be explained before printing, not after distribution."
      ],
      pitfall: "A “may contain” statement added as a safeguard instead of improving the process does not protect the consumer and may be considered misleading."
    }
  ],
  quiz: [
    ["How many allergen groups are listed in Annex II of Regulation 1169/2011?", ["12", "14", "16"], 1],
    ["What most often leads to unintended introduction of an allergen into a product?", ["Storage temperature that is too low", "Cross-contact on a shared line or tools", "Raw material delivery that takes too long"], 1],
    ["A recipe change introduces a new allergen. What should be assessed before the start?", ["Only the price of the raw material", "Label, flow, cleaning, specification and cross-contact risk", "Only the warehouse"], 1],
    ["Allergen cleaning validation is to confirm:", ["That the method can remove a given allergen to a safe level", "That the form has been signed", "That the line looks clean"], 0]
  ]
};

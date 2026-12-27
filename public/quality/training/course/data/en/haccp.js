window.QA_COURSES=window.QA_COURSES||{};window.QA_COURSES.haccp = {
  tier: "basic",
  title: "HACCP from scratch",
  lead: "From the team and product description, through hazard analysis, critical points and limits, to monitoring, corrective actions and verification of the system.",
  mods: [
    "HACCP team and product description",
    "Process flow diagram and on-site verification",
    "Hazard analysis",
    "CCPs, OPRPs and critical limits",
    "Monitoring and corrective actions",
    "Validation and verification"
  ],
  lessons: [
    {
      p: [
        "HACCP (Hazard Analysis and Critical Control Points) is a systematic approach to preventing food safety hazards. Under Art. 5 of Regulation (EC) No 852/2004 a food business operator must put in place and maintain procedures based on HACCP principles. The principles were developed within Codex Alimentarius.",
        "The first step is the HACCP team: people from different areas who know the product and process, e.g. quality, production, maintenance and technology. One person cannot realistically describe the whole process.",
        "Every product or product group needs a description: composition, raw materials, packaging, storage conditions, shelf life, distribution and consumer group, including vulnerable groups. The description is the starting point for all further analysis."
      ],
      pitfall: "A team made up only of quality staff describes the process they know from documents, not from the shop floor. Including production usually reveals differences between the procedure and practice."
    },
    {
      p: [
        "The flow diagram describes every step, from receipt of raw material to dispatch, with parameters and flows. It should also cover supporting steps, e.g. water preparation, washing of packaging and waste.",
        "The diagram must be verified on site. The team follows the route of the product and compares the actual process with the document. Differences must be described and corrected before hazard analysis begins.",
        "A good test is to ask whether every step in the diagram can be shown on the shop floor and whether every step on the shop floor is in the diagram. Discrepancies either way usually mean missing steps in the analysis."
      ],
      pitfall: "A diagram copied from a previous plant or a template does not reflect the actual process and invalidates all further analysis."
    },
    {
      p: [
        "Hazard analysis covers the identification of biological hazards (e.g. Salmonella, Listeria monocytogenes), chemical hazards (e.g. cleaning agent residues, pesticides, mycotoxins) and physical hazards (e.g. metal, glass, plastic). A hazard is an agent that may cause an unacceptable effect for the consumer, not merely its presence.",
        "For each hazard, the likelihood of occurrence and severity of effect are assessed. On this basis the team decides which hazards need control at a critical point or in a prerequisite programme.",
        "The assessment must cover both raw material and process. The same raw material may carry a different risk when stored at room temperature and when stored chilled."
      ],
      pitfall: "A hazard analysis done “at the desk” often misses physical and chemical hazards from washing areas and equipment that do not appear in the recipe."
    },
    {
      p: [
        "A critical control point (CCP) is a step at which control can be applied and is essential to prevent or eliminate a hazard or reduce it to an acceptable level. An example is pasteurisation, which eliminates pathogens if the defined temperature and time are reached.",
        "An OPRP (operational prerequisite programme) is an operational measure that controls a hazard but is not a critical point as defined by the team. For each CCP a critical limit is set, i.e. a value separating safe product from unsafe.",
        "A critical limit must be measurable, e.g. temperature, pH, water activity, time or concentration. A description such as “the product looks good” is not a limit."
      ],
      pitfall: "Setting a CCP wherever there is an important process dilutes the system. Too many critical points mean that nobody really controls them."
    },
    {
      p: [
        "Monitoring is the planned observation or measurement of CCP and OPRP parameters. It states what is measured, how often, by whom, with which instrument and where the result is recorded. The instrument must be checked or calibrated.",
        "When a result goes beyond the limit, a pre-defined corrective action is started: stopping the line, holding the batch, reprocessing where allowed, or destruction. The action must prevent unsafe product from reaching the consumer.",
        "Every deviation and corrective action is recorded. The record shows that the system works and does not just exist on paper."
      ],
      pitfall: "Repeating a measurement until you get a good result without investigating the cause is falsifying monitoring. The first result always stays in the record."
    },
    {
      p: [
        "Validation is evidence that the chosen control measures are able to achieve the intended result, e.g. that pasteurisation under given conditions reduces Salmonella by the required level. It is based on scientific literature, in-plant studies or data from the equipment supplier.",
        "Verification checks whether the system works in practice: internal audits, record reviews, laboratory results for product and environment, complaints and changes in production. Verification is scheduled and recorded.",
        "A review of the HACCP system is necessary at every significant change: new raw material, new line, recipe change, new supplies or new customer requirements."
      ],
      pitfall: "Testing the finished product once a year is not verification of the whole system. Verification covers decisions and actions, not only results."
    }
  ],
  quiz: [
    ["Why should the HACCP team include people from production and maintenance?", ["Because only they can sign documents", "Because they know the actual process and its deviations", "Because employment law requires it"], 1],
    ["The flow diagram was copied from a previous plant. What should you do with it?", ["Leave it, because it is consistent with the industry", "Verify it on site and correct the discrepancies", "Shorten it to make it clearer"], 1],
    ["What is a critical control point (CCP)?", ["Any step that takes time", "A step at which control prevents or eliminates a hazard", "The place where the most employees stand"], 1],
    ["A critical limit should be:", ["Descriptive, e.g. the product looks good", "Measurable, e.g. a specified temperature and time", "Set according to the operator's opinion"], 1],
    ["A CCP monitoring result is outside the critical limit. What next?", ["Repeat the measurement and delete the first result", "Start the defined actions, secure the product and document the decision", "Continue until the end of the shift"], 1],
    ["When should the HACCP system be reviewed?", ["Only once a year, at the audit", "At every significant change to the product or process", "Only after a consumer complaint"], 1]
  ]
};

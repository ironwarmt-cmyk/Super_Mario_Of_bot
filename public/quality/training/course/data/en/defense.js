window.QA_COURSES=window.QA_COURSES||{};window.QA_COURSES.defense = {
  tier: "vip",
  title: "Food Defence & Food Fraud",
  lead: "Protecting the product from deliberate contamination (food defence) and from fraud such as substitution, dilution or false declarations (food fraud). The course is based on a risk approach and practical controls.",
  mods: [
    "Food defence vs food fraud: the difference and scope",
    "Site vulnerability assessment",
    "Access control and supervision of raw materials",
    "Detecting fraud and verifying authenticity",
    "Response plan and communication"
  ],
  lessons: [
    {
      p: [
        "Food defence concerns deliberate action aimed at harming consumers or the company, e.g. sabotage, introducing a substance into the product or disrupting supplies. Food fraud is action for gain, e.g. replacing an ingredient with a cheaper one, dilution, falsifying origin or declarations.",
        "The two areas differ in motivation but need similar tools: risk assessment, access control, supplier supervision and response procedures. That is why they are often handled together.",
        "The scope covers raw materials, packaging, production, warehouse, transport and IT systems, e.g. changes to recipes or labels made without authorisation."
      ],
      pitfall: "Treating food defence as a matter for physical security only misses internal risk and changes to documents, which are more common than sabotage."
    },
    {
      p: [
        "A site vulnerability assessment means going through every step and asking: where could someone deliberately introduce a hazard, how quickly would it be detected and what would the effects be. The assessment covers access to tanks, lines, warehouses and data.",
        "Risk is assessed by likelihood and effect, considering whether a control exists and works. Priorities come from the assessment, not from what is easiest to secure.",
        "The assessment is repeated when the site changes, with new suppliers, a change of personnel or after events in the industry."
      ],
      pitfall: "An assessment done once and forgotten does not reflect changes on site, e.g. a new temporary warehouse or an external transport company."
    },
    {
      p: [
        "Access control covers logging entries to production and storage zones, locking tanks and valves, seals on batches and key control. Access should be limited to the people who need it.",
        "Supervision of raw materials means verifying that the product delivered is the one ordered. This applies to documents, labels, certificates of origin and match of the batch with the order.",
        "Changes in the IT system, recipes and labels need authorisation and an audit trail. It must be possible to establish who changed the data, when and on the basis of which decision."
      ],
      pitfall: "A seal put on a drum and never checked on receipt does not protect against the contents being swapped if nobody compares the seal number with the document."
    },
    {
      p: [
        "Detecting food fraud starts with risk analysis of raw materials: a price well below the market, a change of intermediary, incomplete origin documents, unusual appearance or smell, discrepancies in the specification.",
        "Authenticity verification may include laboratory tests for a specific marker (e.g. fish species, honey origin), document checks and comparison with delivery history. Tests are carried out on the basis of a risk assessment.",
        "Test results and decisions on further purchases are recorded. If the supplier cannot document the origin, the raw material is not accepted."
      ],
      pitfall: "Testing one parameter, e.g. protein, does not detect every kind of fraud. It is important to understand what may be changed and to choose tests for that risk."
    },
    {
      p: [
        "The response plan states what to do when deliberate contamination or fraud is suspected: who reports, who decides to hold the batch, what data are collected and when authorities and customers are notified.",
        "Communication must be quick and consistent. The site prepares templates, contact lists and information on who speaks for the company in advance.",
        "After an event, an analysis is carried out and the vulnerability assessment and controls are updated. Practising the response plan at least once a year shows whether it works."
      ],
      pitfall: "A response plan nobody knows does not work under stress. That is why it is worth practising before something happens."
    }
  ],
  quiz: [
    ["What is the difference between food fraud and food defence?", ["Food fraud is action for gain, food defence concerns deliberate harm", "They are the same concept", "Food fraud concerns transport only"], 0],
    ["Which change most often requires a vulnerability assessment?", ["A change of packaging colour without a change of composition", "A new supplier, a new temporary warehouse or a change of personnel", "A change of canteen opening hours"], 1],
    ["The seal on a drum is broken on receipt, but nobody compares the number with the document. Why is this a problem?", ["Because the seal is too expensive", "Because the check does not confirm that the contents are what was ordered", "Because seals are not needed"], 1],
    ["A raw material has a price well below the market and no origin documents. What should you do?", ["Accept it, because it is a bargain", "Hold acceptance and clarify the origin before a decision is made", "Accept it and add the origin later"], 1],
    ["What should a response plan for suspected deliberate contamination contain?", ["Only a list of apologies for the customer", "People who report, hold decisions and the notification path", "Only information on insurance"], 1]
  ]
};

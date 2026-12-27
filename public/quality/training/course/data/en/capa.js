window.QA_COURSES=window.QA_COURSES||{};window.QA_COURSES.capa = {
  tier: "pro",
  title: "RCA and CAPA that really work",
  lead: "Root cause analysis, corrective and preventive actions and checking effectiveness. The course shows how to tell fixing a symptom from removing the cause.",
  mods: [
    "From non-conformity to decision",
    "Root cause analysis (RCA)",
    "Corrective and preventive actions",
    "Effectiveness and closing a CAPA",
    "Example: a recurring non-conformity"
  ],
  lessons: [
    {
      p: [
        "A non-conformity is any departure from a requirement: product, process or system. The first step is to describe the facts: what, where, when, how much product, who noticed it and what immediate action was taken.",
        "The decision on non-conforming product (release, rework, destruction, hold) must be made by an authorised person and recorded. Only then can you move on to cause analysis.",
        "People should be able to report without fear of consequences. A culture in which employees hide problems makes effective CAPA impossible."
      ],
      pitfall: "An immediate action recorded as “corrected”, without describing exactly what was done, makes later analysis impossible."
    },
    {
      p: [
        "Root cause analysis (RCA) looks for what led to the non-conformity, not for who did it. The most common methods are 5 Whys (asking “why” five times) and the Ishikawa diagram, which groups causes into categories: people, methods, machines, materials, measurement, environment.",
        "Every cause needs evidence. If the team claims that haste was the cause, it must be shown, e.g. from the schedule, staffing and records of that shift.",
        "RCA should end by pointing to a cause that can be controlled. “Human error” is the beginning of the analysis, not the end."
      ],
      pitfall: "Stopping at “the employee was not careful” means the system does not prevent errors. It is worth asking why the situation allowed this mistake."
    },
    {
      p: [
        "Corrective action removes the effect and restores conformity here and now, e.g. replacing a faulty batch or repairing equipment. Preventive action removes the cause so that the problem does not return, including in other parts of the system.",
        "A good action has an owner, a deadline, a scope and a method of verification. An action such as “train staff” without stating what is to change in practice is not enough.",
        "Actions should be proportionate to the risk. A critical non-conformity needs broader action than a minor deviation."
      ],
      pitfall: "Training as the only action after every non-conformity suggests that people are always the cause, which is rarely true."
    },
    {
      p: [
        "CAPA effectiveness is checked on data after a set time: has the non-conformity returned, have indicators improved, has the change been maintained. The effectiveness criterion should be set before the action is implemented.",
        "Closing a CAPA requires a decision by the person responsible for the system and a record with a justification. No recurrence in a short period does not always mean success if production conditions have changed.",
        "If a CAPA was not effective, you go back to cause analysis. This is not a failure but part of the improvement process."
      ],
      pitfall: "A CAPA closed after the action is done, not after the effect is checked, is management for show. The problem returns while the system looks correct."
    },
    {
      p: [
        "Example: every few weeks a foreign body, a fragment of a gasket, appears on one line. The first response is to replace the gasket and record it. RCA shows that the gasket cracks after a change of supplier and at a higher cleaning temperature.",
        "Preventive action includes verifying the specification of the new gasket, a check before and after cleaning and an entry in the supplier review. Effectiveness is checked over three months: number of reports, visual check results and complaints.",
        "This example shows that CAPA combines analysis, a change in the system and measurement of the effect. Without it every report looks like a new problem."
      ],
      pitfall: "Replacing the gasket every week without asking about the cause is costly and does not stop the problem from returning."
    }
  ],
  quiz: [
    ["What should the team do first after detecting a non-conformity?", ["Close the matter without a record", "Describe the facts, take immediate action and record the decision on the product", "Ask the customer whether the problem concerns them"], 1],
    ["The 5 Whys method is used to:", ["Quickly find who is to blame", "Reach the root cause through successive “why” questions", "Calculate repair costs"], 1],
    ["The difference between corrective and preventive action is:", ["Corrective removes the effect, preventive removes the cause", "There is no difference, they are two words for the same thing", "Preventive concerns documents only"], 0],
    ["When can a CAPA be considered effective?", ["When it was closed on time", "When the cause has been removed and there is no recurrence in the set period", "When it has many attachments"], 1],
    ["After a change of gasket supplier a foreign body appears. What is the best preventive action?", ["Buying more gaskets", "Verifying the specification and controlling the new material in the process", "Increasing visual inspection with no other changes"], 1]
  ]
};

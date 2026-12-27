window.QA_COURSES=window.QA_COURSES||{};window.QA_COURSES.audit = {
  tier: "pro",
  title: "Internal audit",
  lead: "Planning, sampling, questions, evidence, classification and reporting of findings. An internal audit should find problems before an external auditor or a customer does.",
  mods: [
    "Audit programme",
    "Audit plan and sample",
    "Audit questions",
    "Objective evidence",
    "Non-conformities and report"
  ],
  lessons: [
    {
      p: [
        "The internal audit programme states which areas, processes and requirements are audited, how often and by whom. It is based on risk, previous audit results, complaints and changes on site. Auditing principles are described in ISO 19011.",
        "An internal auditor should be independent of the audited area, at least in their judgement. They do not have to be external but must not assess their own work.",
        "The programme is approved by management and reviewed when changes occur. Audit results go back to the management review and CAPA planning."
      ],
      pitfall: "A programme that always audits the same, easy areas gives a false sense of control over the system."
    },
    {
      p: [
        "The audit plan sets the objective, scope, criteria (e.g. requirements of the standard and procedures), date, team and schedule. The plan is given to the auditee before the audit.",
        "The audit sample is the part of documents, records and processes that the auditor checks. Sampling should be based on risk and on whether it makes it possible to assess how the process works, not just that it exists.",
        "In process audits it is worth observing work on several shifts and at different stations. One morning does not show how the system works all week."
      ],
      pitfall: "A sample made up only of the latest records misses periods in which problems may have appeared."
    },
    {
      p: [
        "A good audit question is open and concerns an action, e.g. “What do you do when the cold room temperature exceeds the limit?”. A closed question, e.g. “Do you have a procedure?”, gives only a yes or no answer.",
        "The auditor asks people at different levels and compares the answers with documents and observation. A difference between what the manager says and what the operator does is important information.",
        "Questions should come from requirements, not from the auditor's general beliefs. Every question must be linked to a criterion."
      ],
      pitfall: "An auditor who mainly asks what is in the document is not checking the system. A good question starts with “what happens when…”."
    },
    {
      p: [
        "Objective evidence is information that can be verified: a record, an observation, a measurement, an interview confirmed by a record. The auditor's opinion alone is not evidence.",
        "Evidence must be consistent. If the temperature record shows values within limits and the thermometer shows something else, the difference needs explaining, not ignoring.",
        "The auditor records evidence in notes with date, place and source. This way findings can be reconstructed and defended."
      ],
      pitfall: "A finding based on memory or hearsay, without a record or verification, is weak and easy to challenge."
    },
    {
      p: [
        "A non-conformity is a failure to meet a requirement. Classification depends on the effect on food safety and on compliance with the system. The typical split is critical, major and minor, although names may differ between schemes.",
        "The audit report contains the scope, criteria, dates, people, findings with evidence and classification, and recommendations. The auditee prepares a corrective action plan with deadlines and responsible people.",
        "The effectiveness of actions is checked at the next audit or by verification after the deadline. Closing a non-conformity without verification does not end the matter."
      ],
      pitfall: "A report in which findings are general and lack evidence gives management no basis for action, and the auditee does not know what to fix."
    }
  ],
  quiz: [
    ["What should an internal audit programme be based on?", ["The convenience of the audit team", "Risk, previous audit results and complaints", "Only on customer requirements"], 1],
    ["A good audit sample should:", ["Always be as large as possible", "Be matched to the risk and make it possible to assess how the process works", "Cover documents only"], 1],
    ["Which audit question is best?", ["Do you have a procedure?", "What do you do when the cold room temperature exceeds the limit?", "Is everything all right?"], 1],
    ["Objective evidence is:", ["The auditor's opinion", "Information that can be verified, e.g. a record or observation", "A manager's verbal assurance"], 1],
    ["A non-conformity should refer to:", ["The auditor's opinion", "A requirement and objective evidence", "The manager's preferences"], 1]
  ]
};

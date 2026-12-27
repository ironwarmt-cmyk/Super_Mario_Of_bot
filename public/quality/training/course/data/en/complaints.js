window.QA_COURSES=window.QA_COURSES||{};window.QA_COURSES.complaints = {
  tier: "vip",
  title: "Complaints and trends",
  lead: "Receiving and handling complaints, risk assessment, trend analysis and using data to prevent further reports.",
  mods: [
    "Receiving and classifying a complaint",
    "Response and consumer protection",
    "Cause analysis and data",
    "Trends and warning signals",
    "Communication with customers and management"
  ],
  lessons: [
    {
      p: [
        "A complaint is a report of a non-conformity from a customer or consumer: a foreign body, a change in taste, smell, damaged packaging, symptoms after eating or an error on the label. Every complaint is information about the system, even if it seems trivial.",
        "Receiving a report includes recording the data: who is reporting, what, when, where, batch number, photos, samples and contact details. Without a batch number traceability is impossible and the problem may never be solved.",
        "Classification sets the priority: a health hazard, a quality non-conformity or information only. The response time and scope of actions depend on this classification."
      ],
      pitfall: "A complaint recorded without a batch number and without a sample does not allow the cause to be established. A phone call without a record is just as useless."
    },
    {
      p: [
        "The response starts by assessing whether the product may harm the consumer. If so, sales are stopped and withdrawal from the market and recovery from consumers (recall) are considered, in line with the procedure and Art. 19 of Regulation 178/2002.",
        "The site should be able to identify batches on the market quickly and show to whom they were sent. Testing this ability, e.g. with a mock recall, is part of good practice.",
        "Communication with the customer should be factual and based on findings, not guesses. Promises that cannot be kept are worse than a short message about an ongoing investigation."
      ],
      pitfall: "Delaying the decision to hold a batch until the cause is fully explained may expose the consumer to risk and the site to liability."
    },
    {
      p: [
        "Complaint cause analysis combines the report with production data: raw material batch, process parameters, control results, changes of personnel and equipment. Without these data the team is guessing.",
        "It is worth distinguishing the cause of the report from the cause of the problem. A consumer may report a smell that comes from storage at the retailer, not from production. That is why it is important to examine a sample from the batch and from the customer's warehouse where possible.",
        "The result of the analysis is recorded and passed to CAPA if the problem concerns the system. A single complaint with a clear cause may end with a correction; a recurring one needs preventive action."
      ],
      pitfall: "Attributing a complaint to “consumer error” without examining the sample and storage is convenient but often wrong."
    },
    {
      p: [
        "A trend is a recurring pattern in data over time: a growing number of complaints of the same type, problems concentrated on one line, a change after a new supplier starts. Trends are visible only when data are collected and compared.",
        "Pareto analysis shows which complaint categories generate the largest share of reports. Control charts show whether a value is within range and, if not, when the deviation started.",
        "Warning signals also come from outside complaints: test results, social media posts, employee reports and audit results. It is worth combining them before a problem becomes a crisis."
      ],
      pitfall: "A monthly report with a list of complaints but no trend analysis is just an archive. Decisions need a comparison with earlier periods."
    },
    {
      p: [
        "Management should get concise information: number and type of complaints, trend, consumer risk, open CAPAs and decisions needing approval. Detailed data are available but do not replace the review.",
        "Communication with a B2B customer needs agreed channels, response times and a decision on who signs letters. The answer should describe findings and actions, not just apologise.",
        "Every significant complaint should go to the management review, because that is where changes to the system and resources are decided."
      ],
      pitfall: "An apology without a description of actions or a date for an explanation does not reassure the customer and may harm the relationship."
    }
  ],
  quiz: [
    ["Which information is most important when receiving a complaint?", ["The full name of the person reporting", "The batch number and data that make the product traceable", "The person's opinion of the shop"], 1],
    ["What must be done when a complaint concerns a health hazard?", ["Wait for the next report", "Assess the risk and stop sales of the batch according to the procedure", "Reply that it is the consumer's mistake"], 1],
    ["A consumer reports a product smell. What may be the cause other than production?", ["Nothing, because production is always the cause", "Storage at the retailer or at home", "Only the production date"], 1],
    ["What does a Pareto analysis of complaints show?", ["Which categories generate the largest share of reports", "The exact cause of every complaint", "The number of employees on a shift"], 0],
    ["Which sentence best describes the role of trends in complaints?", ["Trends are visible only in annual data", "A trend is a recurring pattern over time that needs a response", "A trend is a single complaint with a big impact"], 1]
  ]
};

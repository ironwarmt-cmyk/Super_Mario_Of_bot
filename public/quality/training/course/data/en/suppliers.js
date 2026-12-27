window.QA_COURSES=window.QA_COURSES||{};window.QA_COURSES.suppliers = {
  tier: "vip",
  title: "Suppliers and raw materials",
  lead: "Assessing and approving suppliers, raw material specifications, GFSI-recognised certificates and control of the quality of what enters the site.",
  mods: [
    "Supplier approval programme",
    "Raw material and packaging specifications",
    "Certificates and verification",
    "Raw material receipt and incoming inspection",
    "Supervision, assessment and change of supplier"
  ],
  lessons: [
    {
      p: [
        "The site is responsible for product safety even if others supply some of the ingredients. The supplier approval programme sets selection criteria, the assessment method, the scope of supervision and the conditions under which a supplier is accepted or excluded.",
        "Assessment criteria include the supplier's quality and safety systems, certificates, delivery history, complaints, ability to fulfil orders and response to non-conformities. The assessment should be documented and kept up to date.",
        "For critical raw materials, e.g. allergenic or with high microbiological risk, requirements are more detailed and include an audit at the supplier or a remote document assessment."
      ],
      pitfall: "A supplier added to the list on the basis of price and one certificate, without a risk assessment, is a weak point of the system."
    },
    {
      p: [
        "A raw material specification describes the requirements: composition, physico-chemical and microbiological parameters, allergens, origin, transport and storage conditions, packaging and the documents the supplier provides.",
        "A packaging specification should cover food contact: material approved for food contact, legal compliance and no migration of substances into the product under foreseeable conditions.",
        "A specification must be approved and updated at every change at the supplier, e.g. a change of recipe, raw material source or production line."
      ],
      pitfall: "A specification that has not changed for several years although the supplier changed the process no longer describes the raw material that actually arrives."
    },
    {
      p: [
        "Food safety system certificates should come from GFSI-recognised schemes, e.g. BRCGS, IFS, FSSC 22000 or SQF. A certificate alone does not guarantee that the supplier meets all requirements in practice.",
        "Verification covers checking the certificate's validity, its scope (does it cover the given product and site), the certification body and the results of the latest audit. Data can be checked in registers made available by the schemes.",
        "A certificate does not replace your own supplier assessment and incoming inspection. The site decides what level of supervision it applies to each supplier."
      ],
      pitfall: "A copy of a certificate that has not been checked for scope and validity may concern another product or a document that has already expired."
    },
    {
      p: [
        "Incoming inspection means checking a delivery before acceptance: transport documents, temperature, condition of packaging, cleanliness of the vehicle, label, batch number and match with the order. Laboratory tests are carried out for high-risk raw materials.",
        "Non-conforming raw material should be isolated and marked as on hold. The decision to release or reject it is made by an authorised person, and the supplier is informed in writing.",
        "Raw material traceability must be maintained: batch number, delivery date and transport document link the raw material with the finished product."
      ],
      pitfall: "Accepting a delivery “on the driver's word” without checking the temperature and label is the shortest way to non-conformities that come to light only at the customer."
    },
    {
      p: [
        "Supplier supervision covers monitoring complaints, test results, punctuality and changes. Supplier assessment is repeated periodically and after every significant event.",
        "A change of supplier needs an assessment: does the new raw material meet the specification, does allergen or microbiological risk change, do the HACCP plan and label need updating. A change without an assessment is a change without control.",
        "A supplier who repeatedly fails to meet requirements should have an improvement plan and, if there is no improvement, be removed from the approved list."
      ],
      pitfall: "Changing a raw material supplier mid-season without updating the specification and allergen map is one of the more common sources of allergen complaints."
    }
  ],
  quiz: [
    ["Why is the site responsible for raw materials from suppliers?", ["Because it must buy only from large companies", "Because it is responsible for the safety of the finished product, whatever the source of the ingredients", "Because the contract with the bank requires it"], 1],
    ["What should a raw material specification contain?", ["Only the price and delivery date", "Composition, parameters, allergens, storage conditions and required documents", "Only the supplier's name"], 1],
    ["A supplier's certificate should be checked for:", ["Only the colour of the logo", "Validity, scope and certification body", "Whether it is in Polish"], 1],
    ["A driver delivers raw material without a temperature record. What should you do?", ["Accept it, because the deadline is urgent", "Hold the delivery for verification and assess conformity", "Accept it after the driver signs"], 1],
    ["A supplier changed the production process of a raw material. What is necessary?", ["Nothing, because it is only a change at the supplier", "An assessment of the effect on the specification, allergens, HACCP and label", "Changing to the next supplier on the list"], 1]
  ]
};

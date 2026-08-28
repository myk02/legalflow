import { CatalogTemplate, V } from "./types";

export const PROPERTY_TEMPLATES_C: CatalogTemplate[] = [
  {
    name: "Land Sale Agreement",
    description: "Sale of land/plot: deposit, balance, transfer, completion and default terms.",
    category: "Property & Tenancy",
    practiceArea: "Conveyancing",
    icon: "MapPin",
    color: "#16a34a",
    tags: ["property"],
    difficulty: "advanced",
    estimatedMinutes: 9,
    popularity: 82,
    templateContent: `AGREEMENT FOR SALE OF LAND

Made on {{date}} between:

SELLER (VENDOR): {{seller_name}}, ID No. {{seller_id}}, P.O. Box {{seller_po_box}}
BUYER (PURCHASER): {{buyer_name}}, ID No. {{buyer_id}}, P.O. Box {{buyer_po_box}}

1. PROPERTY SOLD
All that parcel of land known as {{title_number}} measuring {{acreage}} situated at {{location}}, registered in the name of the Vendor under the Land Registration Act, 2012.

2. SALE PRICE
KES {{purchase_price}} ({{purchase_price_words}}).

3. DEPOSIT
On signing, the Purchaser pays KES {{deposit_amount}} as deposit, receipt whereof is acknowledged.

4. BALANCE AND COMPLETION
The balance of KES {{balance_amount}} is payable on or before {{completion_date}} against delivery of the original title document and duly executed transfer instruments.

5. POSSESSION
Vacant possession delivers on completion and payment in full.

6. ENCUMBRANCES
The Vendor sells free from encumbrances, charges, caveats and adverse claims, and will discharge any subsisting charge from proceeds at completion.

7. TRANSFER AND REGISTRATION
The Vendor executes the transfer instrument and provides photos, PIN certificate and spousal consent where applicable. Costs/stamp duty borne by: {{costs_allocation}}

8. DISCLOSURES
{{disclosures}}

9. DEFAULT
If the Purchaser defaults, the Vendor may rescind after 30 days' notice and retain up to 10% as liquidated damages. If the Vendor defaults, the Purchaser may seek specific performance or rescission with refund plus equivalent damages.

10. DISPUTE RESOLUTION
Mediation first at {{venue_for_mediation}}; thereafter the Environment and Land Court.

Executed in presence of two witnesses; both parties confirm reading and understanding in a language they understand.

SELLER: _____________________ ID: _______ Date: _______
BUYER: _____________________ ID: _______ Date: _______
Witness 1: _____________________ Date: _______
Witness 2: _____________________ Date: _______`,
    variables: [
      V("date", "Date", "date"),
      V("seller_name", "Seller Name"),
      V("seller_id", "Seller ID Number"),
      V("seller_po_box", "Seller P.O. Box"),
      V("buyer_name", "Buyer Name"),
      V("buyer_id", "Buyer ID Number"),
      V("buyer_po_box", "Buyer P.O. Box"),
      V("title_number", "Title / Parcel Number"),
      V("acreage", "Size (ha/acres)"),
      V("location", "Location"),
      V("purchase_price", "Price (KES figures)"),
      V("purchase_price_words", "Price (words)"),
      V("deposit_amount", "Deposit (KES)"),
      V("balance_amount", "Balance (KES)"),
      V("completion_date", "Completion Date", "date"),
      V("costs_allocation", "Costs Allocation", "text", true, "the Purchaser bears statutory costs"),
      V("disclosures", "Disclosures", "textarea", false),
      V("venue_for_mediation", "Mediation Venue", "text", true, "Nairobi"),
    ],
  },
];

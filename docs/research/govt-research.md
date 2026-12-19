# Vamsha: government process, numbers, identity rules, data access (research, 19 Dec 2026)

## READ FIRST: how these facts were obtained
- This session's network blocks direct page fetches: WebFetch/curl to thegavshackathon.com, thehansindia.com, pib.gov.in,
  landrecords.karnataka.gov.in, uidai.gov.in, rbi.org.in, deccanherald.com and every other host tried returned
  "host not allowed". So **no page was opened in full**. Every fact below comes from the search engine's extract of
  the named URL (the search tool reads the page and quotes it). Treat each as "quoted by search from URL X";
  before it goes into the pitch or docs/sources.md, open the URL in a browser and confirm.
- Confidence tags: **[Gov]** = government/official doc; **[News]** = newspaper; **[Blog]** = commercial/law-firm site (weak).
- To read pages directly, these hosts must be allowed in the environment's network settings:
  thegavshackathon.com, www.thehansindia.com, www.deccanherald.com, landrecords.karnataka.gov.in,
  uidai.gov.in, www.pib.gov.in, rbi.org.in, cca.gov.in, rccms.karnataka.gov.in, nadakacheri.karnataka.gov.in,
  sevasindhu.karnataka.gov.in, kaverionline.karnataka.gov.in, apisetu.gov.in, digilocker.gov.in.

---------------------------------------------------------------------------------------------------------------
## A. Official process: inheritance mutation (pauti / pouti khata, varasu) in Karnataka

### A1. Steps as reported
| # | Step | Who / where | Source |
|---|---|---|---|
| 1 | Get the death certificate (e-Janma, registered via Seva Sindhu; download from "Issue Documents" once status = delivered) | Registrar of births & deaths; Seva Sindhu login by phone + OTP | [Gov] https://informatics.nic.in/files/websites/jan-2025/karnatakas-eJanma-revolutionizes-issuance-of-digitally-signed-birth-and-death-certificates.php ; [Blog] https://citizenmatters.in/how-to-get-birth-death-certificate-in-bengaluru-72642 |
| 2 | Family tree certificate (vamshavruksha): "Attestation of Family Tree" at Nadakacheri (Atalji Janasnehi Kendra) or online via Nadakacheri / Seva Sindhu; also at Grama One / Bangalore One / Karnataka One | Deputy Tahsildar / Tahsildar issues after village officer field verification | [Blog] https://www.vaultproptech.com/blogs/how-to-download-family-tree-certificate-online-karnataka-2026-guide ; [Blog] https://alldoors.in/blogs/family-tree-certficate-in-bangalore ; [Blog] https://www.taxaj.com/learn/family-tree-legal-heir-certificate-karnataka-property/ |
| 2a | **New rules, circular dated 17 Jul 2026 (reported):** notarised affidavit on Rs 100 stamp paper in a model format listing every family member (relation, age, marital status) + 2 witnesses; **Aadhaar e-KYC (OTP or biometric) of the applicant mandatory**, Aadhaar must carry a Karnataka address; ID number of every living member written into the affidavit; other proof allowed if a death certificate is missing; field verification before issue; 14 working-day Sakala limit; validity reported as 1 year (sources conflict) | Nadakacheri | [Blog] https://propresolve.com/vamshavruksha-certificate-in-bangalore/ ; [News, Kannada] https://pratidhvani.com/new-rules-for-family-tree-certificates-implemented-new-method/ ; [Blog] https://udyogimitra.in/karnataka-vamshavruksha-certificate-new-guidelines-2026/ ; court doc citing "circulars 2014, 2018, 17.07.2026": https://images.assettype.com/barandbench-kannada/2026-10-06/0vu132q5/B_S_Abhinandan_Kumar_Vs_Jayanagar_Nadakacheri.pdf |
| 2b | Fee: Rs 25 application + Rs 25 service charge at Grama One/Karnataka One; 7-day service time (Seva Sindhu listing as reported). Another source: Rs 40. Older affidavit stamp: Rs 20 | | [Blog] https://alldoors.in/blogs/family-tree-certficate-in-bangalore ; https://www.ezylegal.in/blogs/family-tree-certificate-in-karnataka-vamsha-vriksha |
| 3 | Apply for pauti mutation: **Application Form-1** for pauti/inheritance khata, available at all revenue offices | Village Accountant (VA / Village Administrative Officer) | [News] https://www.thehansindia.com/karnataka/govt-launches-special-campaign-to-transfer-land-records-to-heirs-942796 |
| 4 | VA verifies documents, issues public notice for objections | VA | [Blog] https://anashwar.com/blog/mutation-karnataka-how-to-apply-and-get-extract ; https://www.onecityproperty.com/news/property-mutation-in-karnataka |
| 5 | Notice period: **15 days for inheritance (unregistered) entries, 7 days for registered-document transfers**; said to follow an Oct 2022 rules amendment (earlier 30 days). The statutory text found (Land Record of Rights Rules 1961) still says 30 days in the chavadi. A Landeed page still describes a 30-day notice. **Unresolved: verify against the amended Karnataka Land Revenue Rules.** | | [Blog] onecityproperty (above); [Law text] https://www.legitquest.com/act/karnataka-land-record-of-rights-rules-1961/AF6E ; [Blog] https://web.landeed.com/products/karnataka/inheritance-transfer-bundle |
| 6 | Revenue Inspector inspects & reports; Shirastedar puts up file; **Tahsildar passes mutation order** (or rejects with reasons if an objection is upheld) | RI → Tahsildar | [Blog] https://anashwar.com/blog/mutation-karnataka-how-to-apply-and-get-extract ; [Blog] https://www.thelandbankers.com/e-pouthi-karnataka |
| 7 | RTC updated in Bhoomi; MR extract issued | Bhoomi | as above |
| 8 | **Dispute:** appeal to **Assistant Commissioner under s.136(2) KLR Act 1964**; revision to **Deputy Commissioner under s.136(3)**; a Tahsildar cannot open s.136 proceedings on his own motion; a Special DC (KAS) is not competent for s.136(3) revision; mutation must rest on a valid source of title (s.128). Heirs who do not agree "can take the matter to court" (civil suit for partition/declaration). Revenue courts are tracked on RCCMS (rccms.karnataka.gov.in) | AC → DC → High Court / civil court | [Court] https://future.indiankanoon.org/doc/36375392/ and related results; [News] Hans India (above); [Gov] https://rccms.karnataka.gov.in/rccms/ |

Note: mutation entries are not title. Ownership is decided by revenue authorities/civil courts; an RTC "does not independently establish ownership" ([Blog] https://www.bajajfinserv.in/what-is-rtc-in-karnataka-land-records).

### A2. How the state confirms identity and consent of heirs (as reported)
- **Aadhaar e-KYC by OTP for each heir, captured on the e-Pauti website by the VA:** "OTPs will be obtained via Aadhaar e-KYC and the data will be recorded on the website. If there are multiple heirs, their names will be registered, and OTPs obtained for each" — Hans India campaign article (search extract). https://www.thehansindia.com/karnataka/govt-launches-special-campaign-to-transfer-land-records-to-heirs-942796
- **Village accountant door-to-door visit** using genealogical tree as reference (same source).
- **Notarised affidavit + two witnesses + Aadhaar e-KYC** for the family tree (July 2026 circular, blogs above).
- **Field verification by VA/RI** before family-tree / legal-heir certificate ([Blog] https://vaultproptech.com/blogs/nri-legal-heir-certificate-in-karnataka-2026-guide).
- **Public notice + objection window** (15 days reported) is the consent-by-silence mechanism for non-signing heirs.
- No source found for: video-call verification, e-Sign, or appearance before the Tahsildar for pauti. **No published rule found requiring a video call.**

### A3. The 2025–26 drive (Pauti Khate Andolana / e-Pauti)
| Item | Figure / fact | Date | Source |
|---|---|---|---|
| Campaign launched: doorstep delivery of pauti khate, VAs visit households, separate software built, heirs verified by Aadhaar OTP, free of cost, Form-1 at revenue offices | — | Feb 2025 (per caller; article date not shown in extract) | [News] https://www.thehansindia.com/karnataka/govt-launches-special-campaign-to-transfer-land-records-to-heirs-942796 |
| Plots whose recorded owner is dead (found by Aadhaar seeding of RTCs) | **49.06 lakh plots** | interview, date not shown | [News] https://www.deccanherald.com/india/karnataka/kin-denying-women-land-share-karnataka-minister-krishna-byre-gowda-3895511 |
| Same metric, earlier report | **51 lakh plots** | ~Jan 2025 | [News] Deccan Herald, cited at https://www.deccanherald.com/india/karnataka/97k-land-records-still-in-dead-peoples-names-in-district-3651179 |
| Lands moved to legal heirs under the drive | **~12 lakh** | same interview | [News] Deccan Herald kin-denying article (above) |
| Pauti cases stalled because male relatives deny daughters their share | **~30%** (minister's statement) | same | same |
| Survey numbers "cleared" | 14 lakh+ (commercial site, unverified) | — | [Blog] https://www.thelandbankers.com/e-pouthi-karnataka |
| E-Pouthi software launched | — | — | [News] https://thesouthfirst.com/karnataka/bhoo-guarantee-karnatakas-push-to-clean-up-land-records-grant-ownership/ |
| VA uploads supporting docs into e-Pauti software; Aug 2026 reform for heirs living outside the state | — | Aug 2026 (blog) | [Blog] https://moggs.in/news/karnataka-farmland-inheritance-rules-non-resident-heirs/ |
| Aadhaar–RTC seeding: owners authenticated | **2.21 crore owners of 4.11 crore plots** | — | [News] Deccan Herald via https://www.deccanherald.com/india/karnataka/97k-land-records-still-in-dead-peoples-names-in-district-3651179 search extract |
| Aadhaar seeding claimed 85% vs actual ~50% (in a district report); farmer concerns stalled it | — | — | [News] https://www.thehansindia.com/karnataka/amidst-farmer-concerns-and-official-apathy-aadhaar-rtc-linking-program-gets-stalled-981071 |
| Automatic mutation (Kaveri registration → Bhoomi, J-slip) launched; covers registered transfers, **not death/inheritance** | "72% of documents" / "~98% of khata transfers" (conflicting) | Feb 2026 | [News] https://newsable.asianetnews.com/karnataka-news/karnataka-automated-mutation-system-online-khata-transfer-bhoomi-portal-articleshow-avxlx2u ; [Gov draft] https://cdnbbsr.s3waas.gov.in/s3d69116f8b0140cdeb1f99a4d5096ffe4/uploads/2025/07/20250730596089689.pdf |

Implication for Vamsha: the state already runs the VA-led e-Pauti channel with Aadhaar OTP per heir. Vamsha should prepare and check the
file that goes into that channel, not replace it. The ~30% gender-dispute share is a case type Vamsha cannot resolve; it must route
it to legal aid / civil court and say so.

---------------------------------------------------------------------------------------------------------------
## B. How many people are in each case type
| Case type | Figure | Date | Source | What it actually counts |
|---|---|---|---|---|
| Land still in dead owner's name (state) | 49.06 lakh plots (another report: 51 lakh) | 2025 | DH (above) | Plots (survey/sub-survey numbers) where Aadhaar seeding found the recorded owner dead. Not families, not applications. |
| Same, one district | 97,525 records | — | https://www.deccanherald.com/india/karnataka/97k-land-records-still-in-dead-peoples-names-in-district-3651179 | Records in one district (district name not in extract) |
| Pauti cases pending in some districts | 60,000–80,000 | — | Hans India Aadhaar-RTC article (above) | Per-district pending succession cases (as reported) |
| Moved to heirs by the drive | ~12 lakh lands | 2025 | DH kin-denying | Lands mutated |
| Stalled by denial of daughters' share | ~30% of pauti cases | 2025 | DH kin-denying | Minister's estimate, method not given |
| Revenue court cases (RCCMS, state) | ~6.45 lakh filed/tracked, ~5.75 lakh disposed, **~65,000 pending**; 27% of pending in Bengaluru Urban | mid-2025 draft | [Gov] https://cdnbbsr.s3waas.gov.in/s3d69116f8b0140cdeb1f99a4d5096ffe4/uploads/2025/07/20250730596089689.pdf | All DC/AC/Tahsildar court cases, all types |
| Tahsildar courts pending | 10,774 (May 2023) → 488 | later | search extract (source page not identified) — **unverified** | Tahsildar court cases |
| Bengaluru Urban revenue cases | 16,355 pending; 10,324 at AC level (mostly s.136(2) appeals); 6,153 at AC Bengaluru North | — | [News] https://propnewstime.com/latestnewsstories/MTA3MzI=/bengaluru-urban-district-faces-critical-backlog-of-16-355-land-dispute-cases-in-revenue-courts | Revenue court cases, one district |
| Bengaluru Urban DC court | 4,937 pending; 4,154 > 1 year; 9 Special DCs appointed | — | [News] https://www.thehansindia.com/karnataka/dy-commissioners-court-to-clear-long-pending-revenue-cases-in-special-drive-1050592 | DC court |
| Bengaluru revenue division | 45,482+ pending; minister ordered 12,000 cleared in 3 months | — | [News] https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Frevenue-minister-krishna-byre-gowda-directs-dcs-acs-to-clear-12k-pending-cases-in-next-3-months-2653028 | All revenue courts in the division |
| Land dispute cases, Karnataka district judiciary (civil) | **3,76,622** | 28 Feb 2022 | [Gov] Rajya Sabha answer https://rsdebate.nic.in/bitstream/123456789/726049/1/PQ_256_24032022_U2507_p390_p391.pdf | Civil land-dispute cases; NJDG has no separate rural land category |
| Share of civil cases about land/property | ~two-thirds | survey year not shown | DAKSH (already in sources.md) | Civil district court cases |
| Pending mutations statewide / rejected mutations by reason | **no published figure found** | | | |
| Name mismatch / Aadhaar seeding failures (count) | **no published figure found** (only the 2.21 cr of 4.11 cr seeded figure) | | | |

---------------------------------------------------------------------------------------------------------------
## C. Government identity-verification standards, and what a private JanAI Café operator can use
| Standard | Rule (as quoted) | Who may use it | Can a JanAI Café operator use it directly? | Source |
|---|---|---|---|---|
| Aadhaar authentication (yes/no, OTP, biometric) & e-KYC | Only requesting entities: AUA (authentication) / KUA (AUA + e-KYC), with Sub-AUA/Sub-KUA under them; consent required; Aadhaar number storage restricted; "no individual shall be obliged" to authenticate. 2020 Good Governance Rules + **2025 amendment let private entities authenticate for good governance / service delivery etc. with government approval**: proposal on swik.meity.gov.in, UIDAI assesses, MeitY approves | Approved AUA/KUA, Sub-AUAs | **No.** Not without becoming an approved (Sub-)AUA via MeitY. The operator can only guide the citizen through a government channel that is already an AUA (Seva Sindhu, Nadakacheri, e-Pauti via VA). Karnataka's Dept of Stamps & Registration got approval 31 May 2021 for Aadhaar auth in registration. | [Law firm] https://www.khaitanco.com/thought-leadership/Aadhaar-authentication-for-private-entities ; [Gov] https://uidai.gov.in/images/SOP_Application_form_Template_of_letters_for_Private_entities_11032025.pdf ; [Gov] https://uidai.gov.in/images/Compliance_checklist_for_certifying_compliance_with_controls_that_the_AUAKUA_is_required_to_have_in_place.pdf ; [Gov] https://www.uidai.gov.in/images/resource/State_Govt_proposals_approved_under_the_Aadhaar_Authentication_for_Good_Governance_Social_Welfare_Innovation_Knowledge_Rules_2020.pdf |
| Aadhaar Face Authentication | 200 crore cumulative face-auth transactions by 10 Aug 2025; 28.29 crore in Nov 2025; 150+ entities use it | AUAs only | **No**, same AUA rule | [Gov] https://www.pib.gov.in/PressReleasePage.aspx?PRID=2155249 ; [Gov] https://uidai.gov.in/images/UIDAI_records_231_crore_Aadhaar_authentication_transactions_in_November_2025.pdf |
| Aadhaar eSign | Offered only by licensed CAs acting as eSign Service Providers (ESP); an Application Service Provider (ASP) must be approved by and contract with an ESP; requests digitally signed; only the document hash goes to ESP; audit logs retained | ASPs onboarded with an ESP | **Yes, indirectly**: Vamsha (as ASP) can contract a commercial ESP so each heir e-signs their own consent with Aadhaar OTP; the ESP does the Aadhaar step. Paid per signature; no price found here. Legal effect: valid electronic signature under IT Act; **it does not replace the state's own e-KYC in e-Pauti**. | [Gov] https://www.cca.gov.in/sites/files/pdf/esign/CCA-ESP.pdf ; https://www.cca.gov.in/sites/files/pdf/esign/eSign-APIv3.3.pdf ; https://www.cca.gov.in/sites/files/pdf/esign/ESIGNFAQ.pdf ; https://npci.org.in/what-we-do/nach/faqs/emandate-esign-variant |
| RBI V-CIP (video KYC) | Face liveness/spoof detection + face match; block non-India/spoofed IPs; **live GPS geo-tag + date-time stamp** on recording; **vary sequence/type of questions** to prove real time; trained officials only; photo capture; consent recorded auditable & alteration-proof; disrupted session aborted and restarted; Aadhaar/OVD photo must match | RBI-regulated entities only | Not a legal requirement for land; **use it as the design pattern** for co-heir consent video (no legal status — say so) | [Gov] https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12089 ; https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=11783 |
| Kaveri 2.0 (registration) | Aadhaar linkage + Aadhaar authentication listed as KYC systems; 2024 dept presentation: auth for registration not yet live, face-recognition auth under development; Kaveri download of registration papers was abused to harvest Aadhaar numbers & thumbprints (arrests) | Sub-Registrar | No | [Gov] https://cdnbbsr.s3waas.gov.in/s3d69116f8b0140cdeb1f99a4d5096ffe4/uploads/2024/09/20240912765319552.pdf ; [News] https://www.deccanherald.com/india/karnataka/bengaluru/aadhaar-biometric-scam-duo-from-bihar-arrested-in-b-luru-for-exploiting-govt-portal-2750815 |
| DigiLocker | "Revenue Department – Nadakacheri, Karnataka" is a DigiLocker issuer (documents not listed); Karnataka has 225 issuers. **No source found that Bhoomi RTC/i-RTC is issued into DigiLocker.** | Citizen consent pull; partners need DigiLocker onboarding | Citizen can share their own issued docs; operator integration needs DigiLocker partner onboarding | [Gov] https://cdn.digilocker.gov.in/assets/img/circulars/Letter-to-All-State-Governments-UTs.pdf ; [News] https://www.deccanherald.com/india/karnataka/karnataka-to-expand-digilocker-project-for-rural-scst-people-3980262 |

Bottom line for C: a JanAI Café operator **cannot run Aadhaar OTP/face/e-KYC itself**. Legitimate options:
(1) the citizen does Aadhaar OTP inside the government's own flow (Nadakacheri/Seva Sindhu/e-Pauti), with the operator assisting;
(2) Vamsha integrates an eSign ESP (paid) for heir consent documents; (3) a V-CIP-style recorded, geo-tagged, random-question
consent video as supporting evidence, clearly labelled as non-statutory; (4) a Sub-AUA arrangement or MeitY approval only via a
government partner (long lead time).

---------------------------------------------------------------------------------------------------------------
## D. Data access by portal
| Portal | Public view? | Captcha / login | Official API? | Fetchable by operator legitimately? | Source |
|---|---|---|---|---|---|
| Bhoomi RTC view (landrecords.karnataka.gov.in/service2/RTC.aspx, "View RTC and MR") | Yes, by district-taluk-village-survey no. (no owner-name search) | Captcha; i-RTC wallet needs user ID+password+captcha (paid signed copy) | None published; "RTC XML Verification" service listed, no details found | Yes, manual view per survey no. with captcha solved by a human; automated scraping terms **not found** — treat as needing permission | [Blog] https://www.sobha.com/blog/bhoomi-rtc-pahani-karnataka-land-records-online/ ; https://bankbazaar.com/home-loan/bhoomi-karnataka.html ; https://www.thelandbankers.com/e-pouthi-karnataka |
| Mutation status / MR | Yes, same portal; also SMS to 161 | Captcha | None | Manual | [Blog] https://housing.com/news/all-about-karnataka-bhoomi-rtc-portal/ |
| Village khatedar list | Yes (Kannada) | — | — | Manual | thelandbankers (above) |
| Bhoomi–bank integration | Banks electronically integrated since 2012 | — | Bank-only integration | **Needs department MoU** | [Gov] https://nceg.gov.in/assets/pdf/Bhoomi_Case%20Study_v1.0.pdf |
| Dishaank (KSRSAC app) | Shows RTC owner/extent on map | App | No | Citizen view | [Gov] https://negd.gov.in/isl/Directory/statedata/424 |
| Kaveri Online Services (EC, guidance value) | Guidance value public; EC needs registered account | Register with mobile OTP; EC request → OTP → digitally signed download; fee not confirmed | None published | Yes via citizen/operator account per request | [Blog] https://www.bajajfinserv.in/kaveri-portal-online-guide ; https://housing.com/news/kaveri-online-services |
| e-Janma (death certs) | Via Seva Sindhu, applicant login | Phone OTP | No public API found; integrated internally with Kutumba, Seva Sindhu, Aadhaar | Citizen downloads own certificate | [Gov] informatics.nic.in eJanma article (above) |
| Kutumba (family database) | No public access found | — | Internal to departments | **Needs department MoU** | same |
| Seva Sindhu / Nadakacheri | Citizen applications | Login OTP | No public API found | Operator files on citizen's behalf with citizen's OTP | |
| RCCMS (revenue courts) | Public: pending cases, cause list, judgments | not established | None found | Manual lookup | [Gov] https://rccms.karnataka.gov.in/rccms/ |
| e-Courts / NJDG | Public case status | Captcha (not confirmed by a source here) | No API found; NJDG has no land category | Manual; scraping terms not found | RS answer (above) |
| DigiLocker | Citizen | Login | Partner APIs need onboarding | RTC not confirmed as issued doc | above |
| API Setu | — | — | **No Karnataka revenue/Bhoomi API found** | — | search found none |
| data.gov.in | not checked (host blocked, no search hit) | | | | |

Summary for D: nothing in Karnataka land records has a published open API. Legitimate path for the prototype = the operator
(or citizen) views RTC/MR/EC per case, by hand or with a browser assistant that stops for the captcha and OTP, and the app reads the
downloaded PDF/screen. Bulk or automated access (Bhoomi XML, Kutumba, bank-style Bhoomi integration) needs a Revenue Department
/ Bhoomi Monitoring Cell MoU. Paid: i-RTC signed copies (fee not confirmed), eSign per signature. No terms of use on scraping were found
for any portal — do not claim permission.

---------------------------------------------------------------------------------------------------------------
## E. GAVS / Tech4Bharat event
- **thegavshackathon.com/challenges, /rules and the brochure PDF were unreachable from this session (host not allowed).**
  Nothing verbatim could be extracted. Host must be allowlisted.
- What search showed: 8 themes, 20 problem statements, one per team; tools include Agentic AI, Applied AI Systems and the Lyzr AI
  platform with Lyzr credits; run by Karnataka Arya Vysya Mahasabha with JanAI and RVCE; judging named as technical merit,
  entrepreneurial potential, practicality/scalability (sources disagree); prize pool reported as Rs 9 lakh (HackCulture FAQ) or Rs 15
  lakh/17 prizes elsewhere. Sources: https://hackculture.io/hackathons/tech4bharat-gavs-hackathon ; https://theevents.info/events/tech4bharat-2026 ;
  https://analyticsindiamag.com/ai-news/janai-partners-with-four-universities-to-expand-ai-access-in-rural-india
- What the repo already recorded (not re-verified): /home/user/Vamsha/docs/round1/tech4bharat-plan-1.2-vamsha.md says statement 1.2 =
  "Land records are too unclear to sell, inherit or borrow against" (Agentic AI); judging = Technical (architecture, quality of AI,
  working prototype, innovation) + Entrepreneurial (problem relevance, market, business model, scalability, job creation), weights
  unpublished; rules: agentic = plans, acts in outside systems, case memory, recovers, **human approval before money, legal or
  personal-data actions**; voice-first, vernacular, entry-level Android, patchy signal, **JanAI Café assisted path**, consent,
  **labelled mocks**; field research expected; 1.2 limits: **ownership decisions stay with revenue authorities and courts; every
  valuation carries a range and a confidence**.

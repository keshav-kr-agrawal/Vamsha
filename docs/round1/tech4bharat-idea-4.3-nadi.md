# Tech4Bharat 2026 — Round 1 idea submission (draft)

**Theme 4: Manufacturing & Industry · Problem statement 4.3: Small factories lose production to breakdowns they cannot see coming (Agentic AI)**

Paste the sections below into the HackCulture idea form, matching each to the form's own field names. Anything in
[brackets] must be filled in or confirmed by the team before submitting.

---

## Project name
**Nadi** — it takes a machine's pulse, the way a vaidya reads yours.

## One-line pitch
Nadi turns the phone already in a small factory owner's pocket into a machine doctor: it listens to each machine,
learns what "healthy" sounds like, hears a fault days before the breakdown, and then gets the technician, the part and
the repair window lined up for the owner to approve.

## The problem
A powerloom owner in [Bhiwandi / Erode / Surat], a flour-mill owner in a taluk town and a small machine shop all run
second-hand or ageing machines with no maintenance team. The owner judges machine health by sound and feel. Machines
run until they fail; then the owner calls whichever mechanic is free and sends someone to town for a part. Every
lost day means missed deliveries, emergency part prices and wages paid to workers standing idle.

## Who it is for
- **The owner** of a 5-50 worker unit who doubles as the maintenance department.
- **The local technician**, who today only hears about a machine when it has already stopped.
- **The workers**, who often notice the early signs but have no way to record them.

## What Nadi does (the agent, step by step)
1. **Listen**: the owner places a phone (or a ₹[300-500] clip-on mic/vibration sensor) near each machine for a few
   minutes a day. Nadi records sound and vibration and builds a "healthy pulse" for that machine. No labelled fault data
   is needed: it learns from weeks of normal running, exactly as the brochure demands.
2. **Hear the change**: an anomaly model running **on the phone, offline**, scores each recording against that
   machine's own healthy baseline and tracks the trend over days, so a slow drift (a bearing wearing, a belt loosening,
   an imbalance) is caught before it stops production.
3. **Diagnose**: Nadi names the most likely fault family with a stated confidence and plays the owner the "before and
   after" sound, and a worker can add a voice note ("it smells hot", "it's shaking more") in their own language.
4. **Plan and act**: the agent works out how many days of safe running are likely left, finds an idle window in the
   production schedule, contacts the nearest technician, and asks spare-part dealers for the part and price
   (simulated integrations in the prototype, clearly labelled).
5. **Ask before acting**: the owner gets one voice message in Kannada / Hindi / Tamil / Telugu: what is wrong, how sure
   Nadi is, what it costs to fix now vs later, and the proposed slot. **Stopping production is always the owner's call.**
6. **Prove the fix**: after the repair, Nadi listens again and confirms the machine's pulse is back to its healthy
   baseline. If it isn't, it reopens the case. The repair is verified by the machine itself, not by anyone's word.
7. **Remember**: every machine has a history of readings, faults and repairs, which becomes the record the owner, the
   technician and later an insurer or lender can trust.

**Why it is agentic:** it pursues a goal (no unplanned stoppage) over weeks, acts in outside systems (technician,
parts dealers, schedule), keeps a case per machine, recovers when a repair didn't work or a technician cancels, and
asks the owner before any action that stops production or spends money.

## How we will prove it works (measured performance)
- **Public benchmarks**: anomaly detection scored on the published industrial machine-sound and bearing-fault datasets
  [MIMII / MIMII DUE for fans, pumps, valves and slide rails; CWRU bearing data], reported as AUC against the
  published baselines.
- **Real machines in the field**: recordings from [N] real machines at [named units] over [N] weeks, including any
  fault that develops, with the days of warning Nadi gave.
- **Live on stage**: a small motor or fan running in front of the jury; we add a small imbalance and Nadi hears it,
  diagnoses it, plans the repair; we remove it and Nadi confirms the pulse is healthy again.

## Conditions it is built for
- **Offline first**: detection runs on an entry-level Android phone with no network; messages sync when signal returns.
- **Voice-first and vernacular**: every alert is spoken in the owner's language; workers report by voice.
- **No new skills needed**: no dashboards to read; one spoken alert with one decision.
- **Assisted path**: a JanAI Café operator or the local technician can set up a unit's machines in one visit.
- **Owner stays in charge**: stopping production is always the owner's decision; Nadi only advises and prepares.

## Technology (planned prototype)
- **On-device anomaly detection**: audio and vibration features with a compact model trained only on normal
  running, exported to run in the phone's browser/app offline [team to confirm the model, e.g. an autoencoder on
  mel-spectrograms].
- **Agent orchestration**: Lyzr AI agents (the event's AI partner) for diagnosis, planning, technician and parts
  outreach, with approval gates.
- **Speech**: Indian-language speech in and out [provider to confirm after testing on shop-floor noise].
- **Technician and parts network**: sandboxed messaging and quotes in the prototype, labelled as simulated.

## Business model
- **Owner subscription per machine** [price to test in the field], easily justified by one avoided breakdown day.
- **Technician side**: technicians get a planned week of jobs instead of emergencies; Nadi earns a small booking fee
  per planned repair.
- **Parts and makers**: dealers and equipment makers pay for qualified, early part demand; later, insurers and lenders
  value a machine's verified health history.

## Market and scale
Every small unit with rotating machines has this problem: powerlooms, flour and rice mills, pump sets, small machine
shops and food processing units across India [count from a cited source]. The same listening model generalises across
machine types because it learns each machine's own baseline.

## Job creation and impact
- Fewer lost production days protect the jobs and wages of the workers who stand idle during breakdowns.
- A trained network of local "machine doctors" (technicians using Nadi) gets steady, planned work.
- JanAI Café operators earn by setting up units in their area.

## Field research plan
We will visit [N] units ([powerloom / flour mill / machine shop] in [area]), ask which machine failed last and what it
cost, what workers noticed before it failed, how long a technician and a part took, and record real machines to train
and test Nadi on.

## Team
[Names, colleges and roles of each member]

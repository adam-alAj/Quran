# 33 — Requirements Traceability Matrix

Evidence is recorded by Codex in `docs/traceability/EVIDENCE.md`. “Prompt” numbers refer to files in this folder.

## 1. Functional requirements

| FR | Requirement | Priority | Stories | Prompts |
|---|---|---|---|---|
| FR-001 | The system shall allow a learner to create an account using an approved authentication method. | Must Have | US-001, US-064 | 06, 13 |
| FR-002 | The system shall authenticate registered learners before accessing account-bound progress and synchronization features. | Must Have | US-002 | 06 |
| FR-003 | The system shall provide a secure sign-out function. | Must Have | US-003 | 06 |
| FR-004 | The system shall provide an account recovery process when the selected authentication method supports it. | Should Have | US-004 | 06 |
| FR-005 | The system shall maintain a learner profile associated with the learner account. | Should Have | US-005 | 07 |
| FR-006 | The system shall allow a learner to manage supported learning preferences. | Could Have | US-006 | 07 |
| FR-007 | The system shall organize the curriculum into ordered learning stages, topics, and individual lessons. | Must Have | US-007 | 13 |
| FR-008 | The system shall present the available learning stages and their topics. | Must Have | US-007 | 13 |
| FR-009 | The system shall display each lesson’s title, learning material, and availability status. | Must Have | US-008 | 13 |
| FR-010 | The system shall support a progressive curriculum beginning with Arabic letters/pronunciation foundations and continuing to Tajweed topics. | Must Have | US-009 | 13 |
| FR-011 | The system shall identify the supported riwāyah as Hafs ‘an ‘Asim in the initial release. | Must Have | US-010 | 13 |
| FR-012 | The system shall display lesson explanations in clear, simplified Modern Standard Arabic. | Must Have | US-011 | 14 |
| FR-013 | The system shall present definitions, conditions, types, examples, and common mistakes when relevant to the lesson topic. | Must Have | US-012 | 14 |
| FR-014 | The system shall distinguish educational explanation text from Qur’anic text in the lesson interface. | Must Have | US-013 | 14 |
| FR-015 | The system shall display a lesson’s related references and approved external educational resources when provided. | Should Have | US-014 | 14 |
| FR-016 | The system shall allow ADMINs to update published lesson material without requiring a mobile application release. | Must Have | US-015 | 14 |
| FR-017 | The system shall provide a TTS control for reading eligible educational explanation text aloud. | Must Have | US-016 | 16 |
| FR-018 | The system shall exclude Qur’anic verse text and recitation content from TTS input. | Must Have | US-017 | 16 |
| FR-019 | The system shall provide playback controls appropriate to the selected TTS capability. | Should Have | US-018 | 16 |
| FR-020 | The system shall display approved Qur’anic examples with complete diacritical marks. | Must Have | US-019 | 15 |
| FR-021 | The system shall associate each Qur’anic example with its Surah name and verse number. | Must Have | US-020 | 15 |
| FR-022 | The system shall visually highlight the exact letter, word, or text span associated with the lesson’s Tajweed rule. | Must Have | US-021 | 15 |
| FR-023 | The system shall display a concise explanation connecting the highlighted text to the relevant rule. | Must Have | US-022 | 15 |
| FR-024 | The system shall preserve Qur’anic characters, diacritics, and their correct ordering during storage, retrieval, and rendering. | Must Have | US-023 | 15 |
| FR-025 | The system shall provide authentic human recitation recordings associated with approved Qur’anic examples. | Must Have | US-024 | 17 |
| FR-026 | The system shall identify the reciter associated with each recording when that information is available and approved for display. | Should Have | US-025 | 17 |
| FR-027 | The system shall support a varied set of reciters rather than requiring a single unified reciter. | Should Have | US-026 | 17 |
| FR-028 | The system shall provide audio playback controls for human recitation. | Must Have | US-024 | 17 |
| FR-029 | The system shall not generate, simulate, or synthesize Qur’anic recitation using TTS or generative voice output. | Must Have | US-027 | 17 |
| FR-030 | The system shall allow learners to stream available recitation audio when connected to the internet. | Must Have | US-028 | 18 |
| FR-031 | The system shall allow learners to download supported lesson audio for offline playback. | Must Have | US-029 | 18 |
| FR-032 | The system shall make downloaded educational text and audio accessible without an active network connection. | Must Have | US-032 | 19 |
| FR-033 | The system shall indicate download progress and completion or failure. | Should Have | US-030 | 18 |
| FR-034 | The system shall verify that a downloaded audio asset is complete before marking it available offline. | Should Have | US-031 | 18 |
| FR-035 | The system shall support assessment authoring and management if assessments are approved for the MVP baseline. | Proposed / approval required | US-033 | 26 |
| FR-036 | If mandatory assessments are approved, the system shall present an assessment at the end of each lesson. | Proposed / approval required | US-034, US-036 | 26, 27 |
| FR-037 | If assessment-gated progression is approved, the system shall unlock the next lesson only after the learner passes the preceding lesson assessment. | Proposed / approval required | US-038 | 28 |
| FR-038 | If assessments are included, the system shall support multiple-choice, true/false, and written-verse rule-identification questions. | Proposed / approval required | US-035 | 26 |
| FR-039 | If assessments are included, the system shall allow a learner to retry a failed assessment. | Proposed / approval required | US-037 | 27 |
| FR-040 | The system shall not treat assessment completion or passing as an MVP release condition until the Q27 conflict is resolved. | Must Have | US-039 | 28 |
| FR-041 | The system shall record the learner’s completed lessons. | Must Have | US-040 | 20 |
| FR-042 | The system shall present the learner’s learning progress. | Must Have | US-041 | 20 |
| FR-043 | The system shall support learner levels and rewards as part of the proposed MVP experience. | Should Have | US-044 | 21 |
| FR-044 | The system shall preserve progress records across supported sessions and devices when account synchronization is available. | Should Have | US-042 | 20 |
| FR-045 | The system shall allow a learner to add a lesson to a favorites list. | Must Have | US-045, US-047 | 22 |
| FR-046 | The system shall allow a learner to remove a lesson from favorites. | Must Have | US-046, US-047 | 22 |
| FR-047 | The system shall save the learner’s last learning position where supported. | Should Have | US-043 | 20 |
| FR-048 | The system shall provide a searchable or browsable Tajweed dictionary containing approved terms and definitions. | Should Have | US-048 | 23 |
| FR-049 | The system shall allow a learner to access a term definition from relevant lesson content when term linking is configured. | Could Have | US-049 | 23 |
| FR-050 | The system shall provide an administrative content management interface for authorized users. | Must Have | US-050 | 08 |
| FR-051 | The system shall allow ADMINs to create, edit, organize, and retire stages, topics, and lessons. | Must Have | US-051 | 09 |
| FR-052 | The system shall allow ADMINs to manage Qur’anic examples, verse references, annotations, audio assets, and educational resources. | Must Have | US-052 | 09 |
| FR-053 | The system shall support the content states Draft, Under Review, Approved, and Published. | Must Have | US-053 | 10 |
| FR-054 | The system shall prevent publication of content that has not reached the Approved state. | Must Have | US-056 | 12 |
| FR-055 | The system shall allow an ADMIN to approve or reject submitted religious/educational content after the required qualified verification; the decision and actor are recorded. | Must Have | US-054 | 10 |
| FR-056 | The system shall enforce the approved two-role boundary: ADMIN-only administrative operations and learner-owned access for LEARNER. | Must Have | US-055 | 10 |
| FR-057 | The system shall allow approved content to be published or updated without requiring a new mobile application release. | Must Have | US-057, US-058 | 12 |
| FR-058 | The system shall provide basic analytics for usage and learning activity. | Should Have | US-062 | 25 |
| FR-059 | The system shall support advertisement display in designated non-disruptive interface areas. | Must Have | US-059 | 24 |
| FR-060 | The system shall suppress or avoid advertisements during Qur’anic recitation playback. | Must Have | US-060 | 24 |
| FR-061 | The system shall ensure advertisements do not cover Qur’anic text or its Tajweed highlighting. | Must Have | US-061 | 24 |
| FR-062 | The system shall provide administrative access controls for content and system operations. | Must Have | US-063 | 11 |

## 2. Stories and acceptance criteria

| Story | Title | Priority | Source | Criteria | Prompt |
|---|---|---|---|---|---|
| US-001 | Create a Learner Account | Must Have | FR-001 | AC1–AC4 (4) | 06 |
| US-002 | Sign In to the Application | Must Have | FR-002 | AC1–AC4 (4) | 06 |
| US-003 | Sign Out Securely | Must Have | FR-003 | AC1–AC3 (3) | 06 |
| US-004 | Recover a Learner Account | Should Have | FR-004 | AC1–AC3 (3) | 06 |
| US-005 | View My Learner Profile | Should Have | FR-005 | AC1–AC3 (3) | 07 |
| US-006 | Manage Supported Learning Preferences | Could Have | FR-006 | AC1–AC3 (3) | 07 |
| US-007 | Browse Learning Stages and Topics | Must Have | FR-008, FR-007 | AC1–AC4 (4) | 13 |
| US-008 | View Lessons Within a Topic | Must Have | FR-009 | AC1–AC4 (4) | 13 |
| US-009 | Follow a Progressive Curriculum | Must Have | FR-010 | AC1–AC3 (3) | 13 |
| US-010 | Identify the Supported Riwāyah | Must Have | FR-011 | AC1–AC3 (3) | 13 |
| US-064 | Use the Application in Arabic Right-to-Left Layout | Must Have | NFR-001 | AC1–AC3 (3) | 13 |
| US-011 | Read a Lesson Explanation | Must Have | FR-012 | AC1–AC3 (3) | 14 |
| US-012 | View Structured Lesson Components | Must Have | FR-013 | AC1–AC3 (3) | 14 |
| US-013 | Distinguish Explanation from Qur’anic Text | Must Have | FR-014 | AC1–AC3 (3) | 14 |
| US-014 | Access Lesson References and Resources | Should Have | FR-015 | AC1–AC4 (4) | 14 |
| US-015 | Receive Updated Lesson Content Without an App Update | Must Have | FR-016 | AC1–AC3 (3) | 14 |
| US-065 | See the Educational Aid Disclaimer | Should Have | BR-009 | AC1–AC3 (3) | 14 |
| US-016 | Listen to an Educational Explanation | Must Have | FR-017 | AC1–AC3 (3) | 16 |
| US-017 | Prevent TTS from Reading Qur’anic Text | Must Have | FR-018 | AC1–AC3 (3) | 16 |
| US-018 | Control Explanation Playback | Should Have | FR-019 | AC1–AC3 (3) | 16 |
| US-019 | View Fully Vocalized Qur’anic Examples | Must Have | FR-020 | AC1–AC3 (3) | 15 |
| US-020 | See Surah Name and Verse Number | Must Have | FR-021 | AC1–AC3 (3) | 15 |
| US-021 | Identify the Highlighted Tajweed Rule | Must Have | FR-022 | AC1–AC3 (3) | 15 |
| US-022 | Read the Rule Explanation for a Highlight | Must Have | FR-023 | AC1–AC3 (3) | 15 |
| US-023 | Preserve Qur’anic Characters and Diacritics | Must Have | FR-024 | AC1–AC3 (3) | 15 |
| US-024 | Play the Human Recitation for an Example | Must Have | FR-025, FR-028 | AC1–AC3 (3) | 17 |
| US-025 | See the Reciter Identity | Should Have | FR-026 | AC1–AC3 (3) | 17 |
| US-026 | Hear a Variety of Reciters | Should Have | FR-027 | AC1–AC3 (3) | 17 |
| US-027 | Ensure Recitation Is Never Synthesized | Must Have | FR-029 | AC1–AC3 (3) | 17 |
| US-028 | Stream Recitation Audio Online | Must Have | FR-030 | AC1–AC3 (3) | 18 |
| US-029 | Download Lesson Audio for Offline Use | Must Have | FR-031 | AC1–AC3 (3) | 18 |
| US-030 | Track Download Progress and Outcome | Should Have | FR-033 | AC1–AC3 (3) | 18 |
| US-031 | Verify Downloaded Audio Integrity | Should Have | FR-034 | AC1–AC3 (3) | 18 |
| US-032 | Access Downloaded Content Without a Connection | Must Have | FR-032 | AC1–AC3 (3) | 19 |
| US-033 | Author and Manage Lesson Assessments | Could Have | FR-035 | AC1–AC3 (3) | 26 |
| US-034 | Take a Lesson Assessment | Could Have | FR-036 | AC1–AC4 (4) | 26 |
| US-035 | Answer Supported Question Types | Could Have | FR-038 | AC1–AC4 (4) | 26 |
| US-036 | View Assessment Results | Could Have | FR-036 | AC1–AC3 (3) | 27 |
| US-037 | Retry a Failed Assessment | Could Have | FR-039 | AC1–AC3 (3) | 27 |
| US-038 | Unlock the Next Lesson After Passing | Could Have | FR-037 | AC1–AC3 (3) | 28 |
| US-039 | Record the Assessment Scope Decision | Must Have | FR-040 | AC1–AC3 (3) | 28 |
| US-040 | Record Completed Lessons | Must Have | FR-041 | AC1–AC3 (3) | 20 |
| US-041 | View My Learning Progress | Must Have | FR-042 | AC1–AC3 (3) | 20 |
| US-042 | Synchronize Progress Across Sessions and Devices | Should Have | FR-044 | AC1–AC3 (3) | 20 |
| US-043 | Resume from My Last Learning Position | Should Have | FR-047 | AC1–AC3 (3) | 20 |
| US-044 | View My Level and Earned Rewards | Should Have | FR-043 | AC1–AC3 (3) | 21 |
| US-045 | Add a Lesson to Favorites | Must Have | FR-045 | AC1–AC3 (3) | 22 |
| US-046 | Remove a Lesson from Favorites | Must Have | FR-046 | AC1–AC3 (3) | 22 |
| US-047 | View My Favorites List | Must Have | FR-045, FR-046 | AC1–AC3 (3) | 22 |
| US-048 | Browse and Search Tajweed Terms | Should Have | FR-048 | AC1–AC3 (3) | 23 |
| US-049 | Open a Term Definition from a Lesson | Could Have | FR-049 | AC1–AC3 (3) | 23 |
| US-050 | Access the Administrative Content Interface | Must Have | FR-050 | AC1–AC3 (3) | 08 |
| US-051 | Manage Stages, Topics, and Lessons | Must Have | FR-051 | AC1–AC4 (4) | 09 |
| US-052 | Manage Qur’anic Examples and Annotations | Must Have | FR-052 | AC1–AC4 (4) | 09 |
| US-053 | Submit Content for Review | Must Have | FR-053 | AC1–AC3 (3) | 10 |
| US-054 | Review and Decide on Submitted Content | Must Have | FR-055 | AC1–AC4 (4) | 10 |
| US-055 | Enforce the Two-Role CMS Boundary | Must Have | FR-056 | AC1–AC3 (3) | 10 |
| US-056 | Prevent Publication of Unapproved Content | Must Have | FR-054 | AC1–AC3 (3) | 12 |
| US-057 | Publish Approved Content | Must Have | FR-057 | AC1–AC3 (3) | 12 |
| US-058 | Update Published Content Without an App Release | Must Have | FR-057 | AC1–AC3 (3) | 12 |
| US-059 | Display Non-Disruptive Advertisements | Must Have | FR-059 | AC1–AC3 (3) | 24 |
| US-060 | Suppress Ads During Recitation | Must Have | FR-060 | AC1–AC3 (3) | 24 |
| US-061 | Keep Ads Away from Qur’anic Text | Must Have | FR-061 | AC1–AC3 (3) | 24 |
| US-062 | Collect Basic Usage and Learning Analytics | Should Have | FR-058 | AC1–AC3 (3) | 25 |
| US-063 | Manage Administrative Access Controls | Must Have | FR-062 | AC1–AC3 (3) | 11 |

Total: 65 stories, 205 criteria.

## 3. Non-functional requirements

| NFR | Attribute | Requirement | Built in | Verified in |
|---|---|---|---|---|
| NFR-001 | Arabic RTL rendering | The system shall render Arabic interface content in right-to-left direction with correct text shaping on supported Android devices. | 04, 14, 15 | 29, 30 |
| NFR-002 | Qur’anic diacritics integrity | The system shall preserve all approved Qur’anic diacritics and marks without clipping, omission, or reordering. | 04, 14, 15 | 29, 30 |
| NFR-003 | Qur’anic text accuracy | Published Qur’anic text shall match its verified authoritative source and approved reference metadata. | 09, 10, 12, 15, 17 | 30, 32 |
| NFR-004 | TTS boundary | The TTS subsystem shall accept only eligible educational explanation text and shall exclude Qur’anic text. | 16 | 16, 30 |
| NFR-005 | Recitation authenticity | Qur’anic recitation audio shall be sourced from authentic human recordings approved for use. | 09, 10, 12, 15, 17 | 30, 32 |
| NFR-006 | Content approval | Religious/educational content shall not be publicly available before qualified review and approval. | 09, 10, 12, 15, 17 | 30, 32 |
| NFR-007 | Ad non-interference | Advertisements shall not interrupt recitation playback or obscure Qur’anic text. | 24 | 29, 30 |
| NFR-008 | Security | The system shall enforce authentication and role-based authorization for protected learner and administration functions. | 05, 06, 11, 25 | 30 |
| NFR-009 | Privacy | The system shall collect only data required for the approved product functions and shall document its data practices. | 05, 06, 11, 25 | 30 |
| NFR-010 | Data integrity | Learner progress, favorites, and approved content associations shall be stored and retrieved consistently. | 05, 18, 20 | 29, 30 |
| NFR-011 | Offline availability | Successfully downloaded content shall remain accessible without network connectivity, subject to device storage and licensing constraints. | 18, 19 | 29 |
| NFR-012 | Download integrity | The system shall detect incomplete or failed audio downloads and shall not report them as successfully available offline. | 18, 19 | 29 |
| NFR-013 | Performance | Lesson content and audio controls shall respond within stakeholder-approved performance targets. | 05, 31 | 30, 31 |
| NFR-014 | Reliability | The system shall handle transient network/audio failures without corrupting learner progress or content records. | 05, 18, 20 | 29, 30 |
| NFR-015 | Availability | Backend availability objectives and maintenance windows shall be defined before production launch. | 05, 31 | 30, 31 |
| NFR-016 | Usability | Core learning tasks shall be navigable by beginner users using clear Arabic labels and consistent controls. | 04 and all UI | 30, 32 |
| NFR-017 | Accessibility | Text size, contrast, touch targets, and audio controls shall be reviewed against applicable mobile accessibility guidance. | 04 and all UI | 30, 32 |
| NFR-018 | Maintainability | Curriculum content and media shall be updateable independently of the mobile application binary. | 12 | 29 |
| NFR-019 | Scalability | The service design shall support growth in learners, lessons, and audio assets; capacity targets are TBD. | 05, 31 | 30, 31 |
| NFR-020 | Compatibility | The application shall support the Android versions and device matrix approved for the MVP. | 04 | 30, 32 |
| NFR-021 | Backup and recovery | Backup frequency, retention, recovery point objective, and recovery time objective shall be defined and tested before production. | 05, 31 | 30, 31 |
| NFR-022 | Auditability | Content approval and publication actions shall be attributable to authorized users. | 09, 10, 12, 15, 17 | 30, 32 |
| NFR-023 | Content rights | The project shall retain evidence of permission/licensing for recitation audio and third-party educational resources. | 09, 10, 12, 15, 17 | 30, 32 |
| NFR-024 | Child suitability | If children are included in the launch audience, age-appropriate privacy, advertising, and interaction safeguards shall be defined before release. | D-25 | 32 |

## 4. Business rules

| Rule | Statement | Prompts |
|---|---|---|
| BR-001 | The initial release supports Hafs ‘an ‘Asim only. | 13, 15 |
| BR-002 | Qur’anic recitation must be represented by authentic human recordings; TTS is for educational explanations only. | 14, 16, 17 |
| BR-003 | Qur’anic text and Tajweed educational content require qualified verification/review before publication. | 09, 10, 12, 15, 23 |
| BR-004 | Only Approved content may transition to Published. | 10, 12 |
| BR-005 | ADMINs own content entry and the complete CMS lifecycle; qualified educational/religious verification remains required before publication and is not represented by a separate software role. | 10, 11 |
| BR-006 | Advertisements must not interrupt recitation or cover Qur’anic text. | 24 |
| BR-007 | Offline content is available only after successful download. | 18, 19 |
| BR-008 | The questionnaire’s Q27 answer says no assessments in the first release; the brief requires mandatory assessments. Stakeholder resolution is mandatory before finalizing progression behavior. | 28, 26, 27 |
| BR-009 | The application is an educational aid and does not replace direct instruction by a qualified Qur’an teacher. | 14 |
| BR-010 | The initial business model is free and advertisement-supported; subscriptions are not in the MVP brief. | 24 |

## 5. SRS acceptance criteria

| ID | Criterion | Stories | Prompts |
|---|---|---|---|
| AC-001 | A learner can create an account and sign in using the authentication method selected for MVP. | US-001, US-002 | 06 |
| AC-002 | The learner can browse the published stage/topic/lesson hierarchy. | US-007, US-008 | 13 |
| AC-003 | A lesson displays its approved Arabic explanation and relevant metadata. | US-011, US-012 | 14 |
| AC-004 | Qur’anic examples display full diacritics and correct Surah/verse references. | US-019, US-020, US-023 | 15 |
| AC-005 | The highlighted text span corresponds to the approved Tajweed annotation. | US-021, US-022 | 15 |
| AC-006 | TTS reads educational explanation text and does not accept Qur’anic text as input. | US-016, US-017 | 16 |
| AC-007 | A human recitation recording plays for the relevant approved example. | US-024 | 17 |
| AC-008 | No advertisement interrupts recitation playback or covers Qur’anic text. | US-060, US-061 | 24 |
| AC-009 | A successfully downloaded audio asset can be played with network connectivity disabled. | US-029, US-032 | 18, 19 |
| AC-010 | A failed or incomplete download is not shown as available offline. | US-030, US-031 | 18 |
| AC-011 | A learner can add and remove lessons from favorites. | US-045, US-046 | 22 |
| AC-012 | The learner progress view reflects completed lessons and saved progress. | US-040, US-041, US-043 | 20 |
| AC-013 | ADMIN can create and submit content, but publication remains blocked until the version is explicitly Approved. | US-053, US-055, US-056 | 10, 12 |
| AC-014 | ADMIN can approve or reject after required qualified verification; actor, decision and time are recorded. | US-054 | 10 |
| AC-015 | The system blocks publication of Draft or Under Review content. | US-056 | 12 |
| AC-016 | The initial release does not present other riwāyāt as supported. | US-010 | 13 |
| AC-017 | Assessment behavior matches the final signed-off decision resolving questionnaire Q27 versus the project brief. | US-039 | 28 |
| AC-018 | The agreed Android device/OS compatibility matrix passes the release test suite. | US-064 | 13, 30, 32 |
| AC-019 | Basic analytics events agreed for MVP are recorded without corrupting learner records. | US-062 | 25 |
| AC-020 | All recitation audio and external educational resources have documented usage rights/review status before publication. | US-014, US-027, US-052 | 09, 14, 17 |

## 6. Open questions to decisions

| Open question | Decision |
|---|---|
| OQ-001 | D-01 |
| OQ-002 | D-01 |
| OQ-003 | D-02 |
| OQ-004 | D-03 |
| OQ-005 | D-04 |
| OQ-006 | D-05 |
| OQ-007 | D-05 |
| OQ-008 | D-06 |
| OQ-009 | D-07 |
| OQ-010 | D-08 |
| OQ-011 | D-09 |
| OQ-012 | D-10 |
| OQ-013 | D-11 |
| OQ-014 | D-12 |
| OQ-015 | D-00 |
| OQ-016 | D-13 |
| OQ-017 | D-14 |
| OQ-018 | D-15 |
| OQ-019 | D-16 |
| OQ-020 | D-17 |
| OQ-021 | D-18 |
| OQ-022 | D-19 |
| OQ-023 | D-20 |
| OQ-024 | D-21 |
| OQ-025 | D-22 |

## 7. Deferred criteria

| Criterion | Opened in | Closed in |
|---|---|---|
| US-002-AC4 | 06 | 22 |
| US-003-AC3 | 06 | 17 |
| US-008-AC3 | 13 | 14 |
| US-013-AC1 | 14 | 15 |
| US-013-AC2 | 14 | 15 |
| US-015-AC3 | 14 | 19 |
| US-051-AC3 | 09 | 12 |
| US-052-AC4 | 09 | 10 |
| US-058-AC2 | 12 | 14 |
| US-010-AC2 | 13 | 29 |

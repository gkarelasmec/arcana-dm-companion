# ARCANA — Dungeon Master Companion
## v0.0.16 · Vue / Desktop Preview

Πειραματική desktop έκδοση που συνεχίζει το Vue project v0.0.15 και τον εγκεκριμένο κώδικα v0.0.14 Hotfix 7. Δεν είναι ακόμη πλήρης επανεγγραφή σε Vue ούτε δοκιμασμένος εγκαταστάτης Windows.

### 1. Πριν ξεκινήσεις
- Από την παλιά Hotfix 7: Export `.arcana`, με όλα τα συνημμένα, και κράτησε δεύτερο αντίγραφο. Μην διαγράψεις την παλιά αποθήκευση ή το HTML. Εάν βρίσκεται σε ενεργό Session, πάτησε Save & Exit.
- Εγκατάστησε Node.js LTS (22.12+ ή 24 LTS) από https://nodejs.org/. Άνοιξε νέο terminal μετά την εγκατάσταση.
- Αποσυμπίεσε το ZIP σε έναν μόνιμο τοπικό φάκελο. Η πρώτη εγκατάσταση απαιτεί σύνδεση στο Internet και πρόσβαση στο npm / Electron downloads.

### 2. Δοκιμή ως εφαρμογή Windows
Διπλό κλικ στο `Start_ARCANA_Desktop.cmd`. Το script εγκαθιστά τα πακέτα εφόσον χρειάζεται, δημιουργεί το Vite build και εκκινεί Electron. Δεν χρειάζεται Chrome ή διακομιστής Vite όταν τρέχει η desktop έκδοση. Εναλλακτικά από terminal στον φάκελο:

```powershell
npm install
npm run check
npm test
npm run desktop
```

Κάνε Import **αντιγράφου** του `.arcana` στην εφαρμογή. Η αποθήκευση του Electron είναι ανεξάρτητη από το file:// και από το localhost του Chrome. Το origin της desktop έκδοσης είναι `arcana://app`, με σταθερό κατάλογο userData `%APPDATA%\ARCANA Dungeon Master Companion`. Δεν αποθηκεύεται στον φάκελο του exe. Πριν αλλάξεις έκδοση, κάνε πάντοτε backup.

### 3. Δημιουργία εγκαταστάτη Windows x64
Αφού ολοκληρωθεί η δοκιμή εκκίνησης, τρέξε `Build_Windows_Installer.cmd` ή `npm run dist:win`. Ο στόχος είναι αρχείο NSIS `.exe` στον φάκελο `release/`. Δημιουργούνται συντομεύσεις και γίνεται εγκατάσταση ανά χρήστη. Το uninstall έχει ρυθμιστεί να μη διαγράφει τα user data. Για φορητή έκδοση: `Build_Portable.cmd` ή `npm run dist:portable`. Αυτή χρησιμοποιεί τον ίδιο κατάλογο userData, δεν είναι αυτοδύναμο USB backup. Δεν περιλαμβάνεται ήδη παραγμένο ή ψηφιακά υπογεγραμμένο exe. Το πρώτο build χρειάζεται σύνδεση για τις εξαρτήσεις και τα βοηθητικά εργαλεία. Μην παρακάμπτεις προειδοποιήσεις ασφαλείας χωρίς να ελέγξεις το αρχείο που μόλις έχτισες.

### 4. Οθόνες και components Vue
- App shell, header, footer, Session Chronometer (από v0.0.15).
- Αρχική σελίδα, βιβλιοθήκη καμπανιών, εισαγωγή Session Zero, λίστα sessions, εκκίνηση Game Mode και αναφορά session. Τα components βρίσκονται στο `src/screens/`. Οι ενέργειες καμπάνιας, το IndexedDB και οι εξαγωγές χρησιμοποιούν την υπάρχουσα μηχανή.
- Game Mode navigation, κεντρικός Turn Tracker, Turn Resources, Spell Resources, Spellbook, Mini Audio Player.
- Πλοήγηση Preparation Mode όπου ταιριάζει η υπάρχουσα δομή και κουμπιά εργαλείων χάρτη.
- `src/composables/uiBridge.js`: μεταφορά read-only προβολών από τον υπάρχοντα engine σε reactive components. Τα κουμπιά μάχης εξακολουθούν να καλούν τις ίδιες ενέργειες του engine, άρα δεν δημιουργείται δεύτερη βάση δεδομένων ή σειρά μάχης.
- Ο υπόλοιπος Combat Manager, οι HP bars, τα Conditions, οι φόρμες Preparation Mode, το δεξί Turn Tracker, ο canvas/tabletop renderer, το Player Screen content renderer, ο PDF reader, το Audio Engine και το Journal συνεχίζουν να χρησιμοποιούν την υπάρχουσα μηχανή.

### 5. Desktop σχεδιασμός
- Electron 45.5.0, ξεχωριστά DM / player popup windows και το υπάρχον manual presentation/blackout. Κάθε παράθυρο μπορεί να μετακινηθεί σε άλλη οθόνη. Πλήρης οθόνη μέσω των υπαρχόντων χειριστηρίων ή F11 στο ενεργό παράθυρο (η πραγματική λειτουργία χρειάζεται δοκιμή).
- IndexedDB metadata και assets, ίδιο format backup με HF7. Η native έξοδος ζητά ολοκλήρωση του save από τον renderer· σε αποτυχία επιτρέπει παραμονή για export.
- Single-instance, sandbox, context isolation, nodeIntegration off. Απαγορεύεται η εξωτερική πλοήγηση και τα HTTP(S) requests στο desktop. Τα εξωτερικά links δεν ανοίγουν μέσα στο desktop preview. Το Player Screen βασίζεται ακόμη στη συμβατή same-origin αρχιτεκτονική του παλιού renderer: δεν αποτελεί ξεχωριστό όριο ασφαλείας απέναντι σε κακόβουλο τοπικό χρήστη. Οι κρυφές περιοχές παραμένουν στο DM canvas και η παρουσίαση χρησιμοποιεί το υπάρχον public raster.
- Η HTML έκδοση αναφοράς βρίσκεται στο `reference/`, αυτούσια. Browser development: `npm run dev` ή `Start_ARCANA.cmd` (διαφορετική αποθήκευση από Electron).

### Application language and Windows dialogs

ARCANA uses US English for its interface and generated reports. Dates and times use US English formatting in the user's local time zone. The app preserves multilingual input and the original text in campaign data and exports.

On Windows, the system may display Open and Save As file pickers, system print and printer settings dialogs, and system error dialog controls in the Windows display language. ARCANA sets the Electron/Chromium locale for its own desktop process. The Windows dialog language and a standalone browser's interface language are controlled by their respective environments.

### 6. Έλεγχοι και γνωστοί περιορισμοί
Πέρασαν τα `npm run check`, `npm test` και `npm run build`. Στο Chromium δοκιμάστηκαν η δημιουργία καμπάνιας, τα φίλτρα, η εκκίνηση session με επιλογή παρουσιών, η εξαγωγή αναφοράς και η επαναφόρτωση από IndexedDB. Εκκρεμεί δοκιμή των native παραθύρων Electron και του εγκαταστάτη Windows.

### 7. Απαραίτητη δοκιμή αποδοχής πριν από πραγματικό Session
1. Εκκίνηση desktop, Import backup, επιβεβαίωση χαρακτήρων, σκηνών, χαρτών, ήχων. Κλείσιμο, νέα εκκίνηση και έλεγχος αποθήκευσης.
2. Start/Resume Session και επιβεβαίωση των timers, Break και Save & Exit. Ανεξάρτητα DM και Player Screen, Fullscreen, Present και Blackout.
3. Tabletop με ορατό/κρυφό χάρτη, Rectangle/Freehand Fog, Grid settings, snap, ruler, επιλογή token. Έλεγχος ότι δεν εμφανίζονται κρυφές πληροφορίες στους παίκτες.
4. Combat Manager: σειρά, προσθήκη/αφαίρεση, HP/Temp HP, Conditions, Ready/Used, αλλαγή σειράς, slots και αυτόματο PDF import. Έλεγχος ότι η επανεκκίνηση δεν μηδενίζει πόρους.
5. Music/Ambience/SFX, Mini Player, Loop και Volume. Report σε PDF/DOCX, `.arcana-session` export/import σε δοκιμαστικό επόμενο Session. Export πλήρους backup και επιβεβαίωση ανάκτησης.
6. Μόνο μετά τις παραπάνω δοκιμές: εγκαταστάτης και επανέλεγχος αποθήκευσης στην εγκατεστημένη έκδοση.

**Μην χρησιμοποιήσεις το desktop preview ως μοναδικό αντίγραφο του πραγματικού Campaign μέχρι να ολοκληρωθούν οι δοκιμές.**

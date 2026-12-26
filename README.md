# Cost Analysis

Gestionale per progetti, attività e risultati economici. La sezione **Progetti** riunisce cliente, attività, obiettivi, strumenti, documenti, costi ed entrate. La panoramica dei costi manuali calcola gli addebiti dalle date inserite. Le modifiche a una serie valgono anche per il passato. Per cambiare prezzo da una data, chiudi la serie precedente e inseriscine una nuova.

## Avvio

Con Node 22.12+ esegui `npm ci`, poi `npm run dev -- --port 5187`. La demo usa dati temporanei in memoria. Per il salvataggio copia .env.example in .env.local e inserisci URL e chiave pubblicabile del progetto. Accedi con email e password di un utente Supabase Auth esistente.

## Database condiviso

Le migrazioni in supabase/migrations sono già state applicate sul progetto condiviso. Non riapplicarle e non sincronizzare in blocco la cronologia con quella delle altre app. Lo schema cost_analysis contiene le spese. La funzione public.cost_analysis_portfolio opera con i privilegi del chiamante e restituisce una vista aggiornata dopo ogni modifica. Ogni utente autenticato del progetto condiviso può gestire solo le proprie righe. La sessione del browser usa una chiave dedicata.

## Verifiche

Esegui `npm test` e `npm run build`. Con Chrome installato e il server sulla porta 5187, esegui `node checks/ui.mjs` per provare la demo su desktop e mobile.

## I miei costi

La natura del costo (fisso, variabile o da analizzare) è indipendente dalla frequenza. I riquadri mostrano gli addebiti del mese per il progetto selezionato. Il registro completo mostra le serie, comprese quelle scadute e future. Le categorie sono personalizzabili.

## Analisi Supabase

La sezione Supabase apre il report privato dello spazio corrente tramite la funzione cost_analysis_usage. Il percorso `#supabase` porta alla classifica, `#supabase/<ref>` al dettaglio di un ambiente. Si può anche aprire temporaneamente un report JSON locale. Il file selezionato rimane in memoria e non viene caricato sul server. I pagamenti in USD vengono analizzati separatamente dal registro EUR. Il riepilogo usa i subtotali di fattura, i crediti e il costo dei branch. Le righe di dettaglio mostrano gli importi lordi arrotondati dal fornitore. I collegamenti ai progetti Todoist sono indicativi.

Il formato del file è verificato in src/billing.js con un esempio sintetico in src/billing.test.js. Conservare i report nella cartella locale imports esclusa da Git. Per creare una copia autonoma consultabile offline eseguire `node checks/report.mjs imports/report.json`. Non pubblicare la cartella imports.

Le migrazioni successive aggiungono le tabelle di lavoro, la funzione di importazione e la classificazione dei costi. Sono già state eseguite nel progetto condiviso. Le funzioni operano con i permessi del chiamante.

## Fatture Gmail

La vista Gmail mostra le voci importate per l’utente autenticato. La funzione di lettura opera con i privilegi del chiamante. Il client non ha accesso in scrittura alla tabella. Non vengono memorizzati corpi email o allegati. I riferimenti ai messaggi consentono di consultare gli originali con l’account Gmail corretto.

Le date di ricezione delimitano la ricerca. La tabella mostra la data del documento quando disponibile. Le ricevute sono distinte dalle fatture senza prova del saldo, dalle autorizzazioni, dalle proforma e dai rimborsi. I progetti suggeriti non sono assegnazioni confermate. Gli importi restano nella valuta di origine. I documenti importati restano separati dal registro manuale e confluiscono nella stima per progetto se attribuiti. Questa importazione è puntuale.

Per una copia offline usare `node checks/report.mjs imports/Gmail-report.json` su un array locale di voci. I file privati restano nella cartella imports.

## Progetti

Apri Progetti nella demo o accedi per vedere i tuoi dati. Per il sito configura VITE_SUPABASE_URL e VITE_SUPABASE_KEY in fase di build. Usa esclusivamente la chiave pubblicabile.

- Todoist è una fotografia delle attività aperte. I collegamenti aprono gli originali. Le attività create qui restano nel gestionale.
- Le entrate si inseriscono a mano. Il risultato stimato sottrae agli incassi i costi manuali previsti e i documenti Gmail attribuiti con stato Pagato o Fatturato. Si usano le date dei documenti. Le somme attese e i rimborsi sono esclusi. Senza incassi la scheda mostra un trattino. EUR e USD si consultano separatamente.
- Da ripartire permette di assegnare una spesa a uno o più progetti. Le quote sostituiscono il collegamento iniziale e devono sommare al 100%. Verifica eventuali doppioni tra costi manuali e fatture. I suggerimenti nella scheda Strumenti non ripartiscono importi.
- Per i test di navigazione esegui `node checks/portfolio.mjs` con il server locale attivo. Per una copia privata in sola lettura salva il risultato della funzione in `imports/Progetti-report.json` e genera il file con `node checks/report.mjs imports/Progetti-report.json`.

## Storia e cartella del progetto

La scheda autenticata si apre anche con `#progetto/<uuid>`. La selezione è limitata ai progetti restituiti per l’utente corrente. La scheda mostra i collegamenti HTTPS inseriti in Strumenti. Storia, Diario, Anomalie e archivio dei documenti includono tutte le date. I collegamenti e i commit importati sono stati verificati al momento della raccolta. Le modifiche nel gestionale non aggiornano gli strumenti esterni.

Le stime coprono i mesi compresi tra inizio e fine inclusi. Sono escluse dai costi attribuiti. Per il risultato si sottrae l’IVA indicata sugli incassi e si includono i costi singoli nella valuta selezionata. Le entrate da verificare sono distinte da quelle da incassare. L’importo IVA predefinito è zero.

Per una copia locale modificabile, prepara un JSON privato con un solo progetto, le sole righe pertinenti e `focus` uguale all’ID del progetto. Usa lo stesso comando dei report Progetti. Il pulsante Scarica copia genera un nuovo HTML autonomo che contiene anche le modifiche. I dati restano in chiaro nella copia e non vengono sincronizzati. Conserva i file in uno spazio privato fuori da Git. Senza focus il report resta in sola lettura.

## Accesso ai progetti online

Il collegamento diretto apre la pagina di accesso del gestionale se manca la sessione. Per chiedere l’email di conferma inserisci l’indirizzo dell’account esistente e premi **Richiedi conferma**. Dopo la conferma torna alla scheda originale ed esegui l’accesso. L’app non invia email all’apertura. La sezione Progetti mette in evidenza le schede con note, segnalazioni, aggiornamenti tecnici o costi singoli recenti.

Con il server di sviluppo attivo, `node checks/access.mjs` controlla il percorso di accesso con risposte simulate, senza contattare il servizio di autenticazione.

## Amministratore di uno spazio

Un account dedicato di Supabase Auth può gestire lo spazio di un singolo titolare in Cost Analysis. La delega risiede in `cost_analysis.workspace_admins`. Solo l'amministrazione del database può assegnarla o revocarla. Il client può leggere solo la propria associazione. Le regole di accesso usano il titolare associato per la lettura e il salvataggio dei dati. Le altre applicazioni conservano i propri permessi. Le fatture Gmail restano in sola lettura.

Il pulsante **Admin** permette di cambiare la password dell'account dedicato. Le credenziali e le associazioni reali restano fuori dal repository.

## Consumi Supabase

La tabella cost_analysis.usage_reports contiene una fotografia per spazio e mese. Si aggiorna con un’importazione esplicita sul server. L’app può leggere l’ultimo report del proprio spazio. Non conserva i messaggi dei log, i file, i testi delle query o le identità degli utenti monitorati.

- Le fatture utilizzano i rispettivi cicli di addebito. Le metriche operative coprono sette finestre consecutive di 24 ore. La classifica filtra i dati incompleti dal calcolo dei totali e degli ambienti da verificare.
- Le richieste al gateway e le invocazioni Edge sono contatori distinti. La dimensione delle risposte è la somma dei Content-Length disponibili. La copertura è riportata per ogni finestra.
- Gli utenti con accesso o sessione aggiornata sono conteggiati sui 30 giorni precedenti la lettura. Le medie SQL sono ricavate da pg_stat_statements per i ruoli delle API, con la data di reset propria di ogni database.
- La simulazione di ripartizione usa lo spazio delle tabelle e degli indici applicativi per schema. Lo schema public rimane separato. Gli importi simulati non aggiornano il registro dei costi.
- La segnalazione di attività ridotta richiede al massimo due richieste al gateway, zero invocazioni Edge nella settimana e nessun segnale Auth nei 30 giorni. Vanno controllati anche i processi esterni e i collegamenti diretti al database prima di intervenire.

# Cost Analysis

Cruscotto in italiano per costi mensili, annuali e singoli, con importi in centesimi di euro. Gli addebiti sono calcolati dalle date inserite, senza importare fatture né verificare pagamenti. Le modifiche a una serie valgono anche per il passato. Per cambiare prezzo da una data, chiudi la serie precedente e inseriscine una nuova.

## Avvio

Con Node 22.12+ esegui `npm ci`, poi `npm run dev -- --port 5187`. La demo usa dati temporanei in memoria. Per il salvataggio copia .env.example in .env.local e inserisci URL e chiave pubblicabile del progetto. Accedi con email e password di un utente Supabase Auth esistente.

## Database condiviso

La migrazione in supabase/migrations è già stata eseguita direttamente in SQL sul progetto condiviso. Non riapplicarla e non sincronizzare in blocco la cronologia con quella delle altre app. Lo schema cost_analysis contiene le spese. La funzione public.cost_analysis_entries opera con i privilegi del chiamante. Ogni utente autenticato del progetto condiviso può gestire solo le proprie righe. La sessione del browser usa una chiave dedicata.

## Verifiche

Esegui `npm test` e `npm run build`. Con Chrome installato e il server sulla porta 5187, esegui `node checks/ui.mjs` per provare la demo su desktop e mobile.

## I miei costi

La natura del costo (fisso, variabile o da analizzare) è indipendente dalla frequenza. I riquadri mostrano gli addebiti del mese per il progetto selezionato. Il registro completo mostra le serie, comprese quelle scadute e future. Le categorie sono personalizzabili.

## Analisi Supabase

La sezione Supabase legge un report JSON locale. Il file rimane in memoria e non viene caricato sul server. I pagamenti in USD vengono analizzati separatamente dal registro EUR. Il riepilogo usa i subtotali di fattura, i crediti e il costo dei branch. Le righe di dettaglio mostrano gli importi lordi arrotondati dal fornitore. I collegamenti ai progetti Todoist sono indicativi.

Il formato del file è verificato in src/billing.js con un esempio sintetico in src/billing.test.js. Conservare i report nella cartella locale imports esclusa da Git. Per creare una copia autonoma consultabile offline eseguire `node checks/report.mjs imports/report.json`. Non pubblicare la cartella imports.

Le migrazioni successive aggiungono le tabelle di lavoro, la funzione di importazione e la classificazione dei costi. Sono già state eseguite nel progetto condiviso. Le funzioni operano con i permessi del chiamante.

## Fatture Gmail

La vista Gmail mostra le voci importate per l’utente autenticato. La funzione di lettura opera con i privilegi del chiamante. Il client non ha accesso in scrittura alla tabella. Non vengono memorizzati corpi email o allegati. I riferimenti ai messaggi consentono di consultare gli originali con l’account Gmail corretto.

Le date di ricezione delimitano la ricerca. La tabella mostra la data del documento quando disponibile. Le ricevute sono distinte dalle fatture senza prova del saldo, dalle autorizzazioni, dalle proforma e dai rimborsi. I progetti suggeriti non sono assegnazioni confermate. Gli importi restano nella valuta di origine e non si sommano automaticamente al registro manuale o ai report di altri portali. Questa importazione è puntuale.

Per una copia offline usare `node checks/report.mjs imports/Gmail-report.json` su un array locale di voci. I file privati restano nella cartella imports.

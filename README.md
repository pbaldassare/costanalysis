# Cost Analysis

Cruscotto in italiano per costi mensili, annuali e singoli, con importi in centesimi di euro. Gli addebiti sono calcolati dalle date inserite, senza importare fatture né verificare pagamenti. Le modifiche a una serie valgono anche per il passato. Per cambiare prezzo da una data, chiudi la serie precedente e inseriscine una nuova.

## Avvio

Con Node 22.12+ esegui `npm ci`, poi `npm run dev -- --port 5187`. La demo usa dati temporanei in memoria. Per il salvataggio copia .env.example in .env.local e inserisci URL e chiave pubblicabile del progetto. Accedi con email e password di un utente Supabase Auth esistente.

## Database condiviso

La migrazione in supabase/migrations è già stata eseguita direttamente in SQL sul progetto condiviso. Non riapplicarla e non sincronizzare in blocco la cronologia con quella delle altre app. Lo schema cost_analysis contiene le spese. La funzione public.cost_analysis_entries opera con i privilegi del chiamante. Ogni utente autenticato del progetto condiviso può gestire solo le proprie righe. La sessione del browser usa una chiave dedicata.

## Verifiche

Esegui `npm test` e `npm run build`. Con Chrome installato e il server sulla porta 5187, esegui `node checks/ui.mjs` per provare la demo su desktop e mobile.

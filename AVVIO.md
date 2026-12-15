# PK Parrucchieri · Avvio

Il frontend pubblico è in `dist/`. Per provare l’intera applicazione serve Node.js 24 o superiore: `npm start` e apri `http://localhost:8080`. L'applicazione parte in demo. Per attivare la ricezione, configura una chiave casuale di almeno 24 caratteri in `PK_ADMIN_TOKEN` e un volume persistente in `PK_DATA_DIR`. Il container Docker espone la porta 8080 e usa il volume `/app/data`. Esegui una sola istanza per volume SQLite.

- Modulo pubblico: `/appuntamento.html`.
- Area salone: `/gestione.html`. Il codice è condiviso solo con chi gestisce le richieste. Si può richiamare il cliente e registrare la conferma o la chiusura. La conferma è manuale e non parte un SMS o un’email.
- In produzione usa HTTPS, limita l’accesso all’area salone ai dispositivi autorizzati, configura limiti sul reverse proxy, backup del volume e cancellazione secondo la conservazione approvata. Il database deve restare fuori dalla cartella pubblica. Il token è una variabile del server, mai un file nella repo.
- Conferma informativa, logica dell’agenda, orari, telefono e foto prima di aprire il modulo ai clienti. L’anteprima è noindex; la preparazione SEO è in `lancio/` e l’audit in README.md.
- GitHub ospita il sorgente. Un hosting statico può mostrare la demo, mentre la ricezione interna richiede l’avvio del server Node.

## Foto e stile

Il ritratto di apertura è un’immagine di campagna generata, dichiarata illustrativa. Le fotografie dei lavori e degli interni sono di PK. Bodoni Moda è distribuito con SIL OFL in `dist/media/Bodoni-OFL.txt`.

Logo fornito dal cliente. Foto dei lavori e tre inquadrature degli interni dalla homepage pubblica di PK, individuata tramite ricerca web. Il GIF è composto dai tre interni reali. Con movimento ridotto il sito mostra una foto statica. La provenienza delle immagini di Google Maps non era verificabile; perciò la versione usa le foto pubblicate da PK.
- https://www.pkparrucchieri.com/
- https://www.pkparrucchieri.com/taglio-donna

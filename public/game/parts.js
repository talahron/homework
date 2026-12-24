// Brings a part of the game that is needed only now and then: `files` are all
// that come with it, `load` imports the first of them.
//
// Many browsers, Chrome 145 among them, remember for as long as the page is
// open that an import has failed, and never ask for the file again. A lost
// connection must not end there. So the files are fetched first, which may fail
// as often as it likes, and only what has arrived is imported.
export async function bring(files, load) {
  await Promise.all(
    files.map(async (file) => {
      const reply = await fetch(new URL(file, import.meta.url));
      if (!reply.ok) throw Error(file + ' ' + reply.status);
      await reply.arrayBuffer();
    }),
  );
  return load();
}

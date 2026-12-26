import StarterKit from "@tiptap/starter-kit";

/** The formatting DocSpace documents support. Shared by the editor and file import. */
export const documentExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    link: { openOnClick: false },
  }),
];

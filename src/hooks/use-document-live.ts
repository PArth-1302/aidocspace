import { useEffect, useRef, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { documentTopic, presentPeople, type PresentPerson } from "@/lib/presence";

/** Why the document should be re-read: a change was announced, or the live connection (re)started. */
export type LiveReason = "event" | "join" | "reconnect";

/**
 * Joins a document's live topic. Reports who else has the document open and calls onChanged
 * when the document or its sharing changed. Events carry no data; the caller re-reads the
 * document through the normal access rules.
 */
export function useDocumentLive({
  documentId,
  userId,
  name,
  enabled,
  onChanged,
}: {
  documentId: string;
  userId: string;
  /** The signed-in user's display name, shown to the others. */
  name: string;
  /** False once the person can no longer open the document: they leave the topic. */
  enabled: boolean;
  onChanged: (reason: LiveReason) => void;
}) {
  const [people, setPeople] = useState<PresentPerson[]>([]);
  const [live, setLive] = useState(false);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const onChangedRef = useRef(onChanged);

  useEffect(() => {
    onChangedRef.current = onChanged;
  }, [onChanged]);

  useEffect(() => {
    if (!enabled) return;
    let joinedBefore = false;
    const channel = supabase.channel(documentTopic(documentId), {
      config: { private: true, presence: { key: userId } },
    });
    channelRef.current = channel;
    channel
      .on("presence", { event: "sync" }, () => {
        setPeople(presentPeople(channel.presenceState(), userId));
      })
      .on("broadcast", { event: "changed" }, () => onChangedRef.current("event"))
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setLive(true);
          // Events sent while disconnected are not replayed.
          onChangedRef.current(joinedBefore ? "reconnect" : "join");
          joinedBefore = true;
        } else {
          setLive(false);
          setPeople([]);
        }
      });

    return () => {
      channelRef.current = null;
      setLive(false);
      setPeople([]);
      void supabase.removeChannel(channel);
    };
  }, [documentId, userId, enabled]);

  // Announce this person once connected, and again when their name changes.
  useEffect(() => {
    if (!live || !name) return;
    void channelRef.current?.track({ userId, name });
  }, [live, name, userId]);

  return { people, live };
}

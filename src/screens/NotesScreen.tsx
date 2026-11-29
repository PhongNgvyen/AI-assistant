import { useEffect, useState } from "react";

import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  onValue,
  push,
  ref,
  remove,
} from "firebase/database";

import { database } from "../services/firebase";

type Note = {
  id: string;
  content: string;
};

export default function NotesScreen() {
  const [input, setInput] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);

  useEffect(() => {
    const notesRef = ref(database, "notes");

    const unsubscribe = onValue(notesRef, (snapshot) => {
      const data = snapshot.val();

      if (!data) {
        setNotes([]);
        return;
      }

      const loadedNotes: Note[] = Object.entries(data).map(
        ([id, value]) => {
          const note = value as {
            content: string;
          };

          return {
            id,
            content: note.content,
          };
        }
      );

      setNotes(loadedNotes.reverse());
    });

    return () => unsubscribe();
  }, []);

  const addNote = async () => {
    const content = input.trim();

    if (!content) {
      return;
    }

    const notesRef = ref(database, "notes");

    await push(notesRef, {
      content,
    });

    setInput("");
  };

  const deleteNote = async (id: string) => {
    const noteRef = ref(database, `notes/${id}`);

    await remove(noteRef);
  };

  const renderNote = ({
    item,
  }: {
    item: Note;
  }) => {
    return (
      <View style={styles.noteCard}>
        <Text style={styles.noteText}>
          {item.content}
        </Text>

        <Pressable
          style={styles.deleteButton}
          onPress={() => deleteNote(item.id)}
        >
          <Text style={styles.deleteButtonText}>
            Delete
          </Text>
        </Pressable>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Notes
      </Text>

      <Text style={styles.subtitle}>
        Save quick notes for JARVIS.
      </Text>

      <View style={styles.inputArea}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Write a note..."
          placeholderTextColor="#777777"
          multiline
        />

        <Pressable
          style={styles.addButton}
          onPress={addNote}
        >
          <Text style={styles.addButtonText}>
            Add
          </Text>
        </Pressable>
      </View>

      {notes.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>
            No notes
          </Text>

          <Text style={styles.emptyText}>
            Your saved notes will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={notes}
          keyExtractor={(item) => item.id}
          renderItem={renderNote}
          contentContainerStyle={styles.noteList}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    padding: 20,
  },

  title: {
    color: "#ffffff",
    fontSize: 26,
    fontWeight: "700",
  },

  subtitle: {
    color: "#737373",
    marginTop: 7,
    marginBottom: 20,
  },

  inputArea: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
    marginBottom: 20,
  },

  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 110,
    backgroundColor: "#181818",
    borderWidth: 1,
    borderColor: "#303030",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: "#ffffff",
  },

  addButton: {
    backgroundColor: "#e5e5e5",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
  },

  addButtonText: {
    color: "#000000",
    fontWeight: "700",
  },

  emptyCard: {
    backgroundColor: "#121212",
    borderWidth: 1,
    borderColor: "#292929",
    borderRadius: 14,
    padding: 20,
  },

  emptyTitle: {
    color: "#e5e5e5",
    fontSize: 16,
    fontWeight: "600",
  },

  emptyText: {
    color: "#737373",
    marginTop: 7,
  },

  noteList: {
    paddingBottom: 20,
  },

  noteCard: {
    backgroundColor: "#121212",
    borderWidth: 1,
    borderColor: "#292929",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },

  noteText: {
    color: "#f5f5f5",
    fontSize: 16,
    lineHeight: 22,
  },

  deleteButton: {
    alignSelf: "flex-start",
    marginTop: 12,
    backgroundColor: "#2a2a2a",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },

  deleteButtonText: {
    color: "#d4d4d4",
    fontWeight: "600",
  },
});
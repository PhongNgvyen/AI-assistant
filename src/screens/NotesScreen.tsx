import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from "react-native";

import {
  onValue,
  push,
  ref,
  remove,
} from "firebase/database";

import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";

import { database } from "../services/firebase";

type Note = {
  id: string;
  content: string;
};

type NoteRowProps = {
  note: Note;
  onDelete: (
    id: string
  ) => Promise<void>;
};

function NoteRow({
  note,
  onDelete,
}: NoteRowProps) {
  const swipeableRef =
    useRef<any>(null);

  const confirmDelete = () => {
    Keyboard.dismiss();

    Alert.alert(
      "Delete note?",
      `"${note.content}" will be permanently deleted.`,
      [
        {
          text: "Cancel",
          style: "cancel",
          onPress: () => {
            swipeableRef.current?.close();
          },
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await onDelete(note.id);
          },
        },
      ]
    );
  };

  return (
    <View style={styles.rowContainer}>
      <Swipeable
        ref={swipeableRef}
        friction={2}
        rightThreshold={80}
        overshootRight={false}
        onSwipeableOpen={confirmDelete}
        renderRightActions={() => (
          <View
            style={
              styles.deleteAction
            }
          >
            <Text
              style={
                styles.deleteActionTitle
              }
            >
              Delete
            </Text>

            <Text
              style={
                styles.deleteActionText
              }
            >
              note
            </Text>
          </View>
        )}
      >
        <View style={styles.noteCard}>
          <Text style={styles.noteText}>
            {note.content}
          </Text>
        </View>
      </Swipeable>
    </View>
  );
}

export default function NotesScreen() {
  const [notes, setNotes] =
    useState<Note[]>([]);

  const [input, setInput] =
    useState("");

  useEffect(() => {
    const notesRef =
      ref(database, "notes");

    const unsubscribe = onValue(
      notesRef,
      (snapshot) => {
        const data =
          snapshot.val();

        if (!data) {
          setNotes([]);
          return;
        }

        const loadedNotes: Note[] =
          Object.entries(data).map(
            ([id, value]) => {
              const note =
                value as {
                  content: string;
                };

              return {
                id,
                content:
                  note.content,
              };
            }
          );

        setNotes(
          loadedNotes.reverse()
        );
      }
    );

    return () =>
      unsubscribe();
  }, []);

  const addNote = async () => {
    const content =
      input.trim();

    if (!content) {
      return;
    }

    Keyboard.dismiss();

    try {
      const notesRef =
        ref(database, "notes");

      await push(notesRef, {
        content,
      });

      setInput("");
    } catch (error) {
      console.error(
        "Could not save note:",
        error
      );

      Alert.alert(
        "Save failed",
        "The note could not be saved."
      );
    }
  };

  const deleteNote =
    async (id: string) => {
      try {
        await remove(
          ref(
            database,
            `notes/${id}`
          )
        );
      } catch (error) {
        console.error(
          "Could not delete note:",
          error
        );

        Alert.alert(
          "Delete failed",
          "The note could not be deleted."
        );
      }
    };

  const renderNote = ({
    item,
  }: {
    item: Note;
  }) => {
    return (
      <NoteRow
        note={item}
        onDelete={deleteNote}
      />
    );
  };

  return (
    <TouchableWithoutFeedback
      onPress={Keyboard.dismiss}
      accessible={false}
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : undefined
        }
        keyboardVerticalOffset={90}
      >
        <View style={styles.header}>
          <Text style={styles.title}>
            Notes
          </Text>

          <Text
            style={styles.subtitle}
          >
            Saved notes from you and JARVIS
          </Text>
        </View>

        <View
          style={styles.inputArea}
        >
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Write a note..."
            placeholderTextColor="#737373"
            multiline
          />

          <Pressable
            style={[
              styles.addButton,

              !input.trim() &&
                styles.buttonDisabled,
            ]}
            onPress={addNote}
            disabled={
              !input.trim()
            }
          >
            <Text
              style={
                styles.addButtonText
              }
            >
              Add
            </Text>
          </Pressable>
        </View>

        {notes.length === 0 ? (
          <View
            style={
              styles.emptyContainer
            }
          >
            <Text
              style={
                styles.emptyTitle
              }
            >
              No notes yet
            </Text>

            <Text
              style={
                styles.emptyText
              }
            >
              Add a note here or ask
              JARVIS to save one for you.
            </Text>
          </View>
        ) : (
          <FlatList
            data={notes}
            keyExtractor={(item) =>
              item.id
            }
            renderItem={renderNote}
            contentContainerStyle={
              styles.list
            }
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={
              Platform.OS === "ios"
                ? "interactive"
                : "on-drag"
            }
          />
        )}
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        "#000000",
    },

    header: {
      paddingHorizontal: 16,
      paddingTop: 20,
      paddingBottom: 16,
    },

    title: {
      color: "#ffffff",
      fontSize: 28,
      fontWeight: "700",
    },

    subtitle: {
      color: "#737373",
      fontSize: 14,
      marginTop: 6,
    },

    inputArea: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 10,
      paddingHorizontal: 16,
      paddingBottom: 16,
    },

    input: {
      flex: 1,
      minHeight: 48,
      maxHeight: 110,
      backgroundColor:
        "#151515",
      borderWidth: 1,
      borderColor:
        "#303030",
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: "#ffffff",
      fontSize: 16,
    },

    addButton: {
      backgroundColor:
        "#e5e5e5",
      paddingHorizontal: 20,
      paddingVertical: 15,
      borderRadius: 14,
    },

    addButtonText: {
      color: "#000000",
      fontWeight: "700",
    },

    buttonDisabled: {
      opacity: 0.4,
    },

    list: {
      paddingHorizontal: 16,
      paddingBottom: 20,
    },

    rowContainer: {
      marginBottom: 12,
      borderRadius: 14,
      overflow: "hidden",
    },

    noteCard: {
      backgroundColor:
        "#151515",
      borderWidth: 1,
      borderColor:
        "#292929",
      borderRadius: 14,
      padding: 16,
    },

    noteText: {
      color: "#f5f5f5",
      fontSize: 16,
      lineHeight: 22,
    },

    deleteAction: {
      width: 140,
      backgroundColor:
        "#b91c1c",
      justifyContent:
        "center",
      alignItems: "center",
      paddingHorizontal: 10,
    },

    deleteActionTitle: {
      color: "#ffffff",
      fontSize: 16,
      fontWeight: "700",
    },

    deleteActionText: {
      color: "#ffffff",
      fontSize: 12,
      opacity: 0.85,
      marginTop: 2,
    },

    emptyContainer: {
      flex: 1,
      justifyContent:
        "center",
      alignItems: "center",
      paddingHorizontal: 40,
    },

    emptyTitle: {
      color: "#d4d4d4",
      fontSize: 18,
      fontWeight: "600",
    },

    emptyText: {
      color: "#737373",
      textAlign: "center",
      marginTop: 8,
      lineHeight: 20,
    },
  });
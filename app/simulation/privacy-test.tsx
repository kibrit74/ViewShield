import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useLocalization } from '../../hooks/use-localization';
import ViewShieldEngine from '../../src/services/ViewShieldEngine';

interface Message {
    id: number;
    text: string;
    isUser: boolean;
}

export default function PrivacyTestScreen() {
    const router = useRouter();
    const { t } = useLocalization();
    const [inputText, setInputText] = useState('');
    const [messages, setMessages] = useState<Message[]>([
        { id: 1, text: 'Merhaba! Gizlilik filtresini test etmek için mesaj yazın.', isUser: false },
        { id: 2, text: 'Telefonu sağa/sola eğerek metinlerin görünürlüğünü kontrol edin.', isUser: false },
    ]);

    const protectionMode = ViewShieldEngine.getProtectionMode();

    const sendMessage = () => {
        if (!inputText.trim()) return;

        const newMessage: Message = {
            id: Date.now(),
            text: inputText,
            isUser: true,
        };

        setMessages(prev => [...prev, newMessage]);
        setInputText('');

        // Auto-reply after 500ms
        setTimeout(() => {
            const replies = [
                'Bu bir test yanıtıdır. Gizlilik filtresini test edin!',
                'Telefonu eğdiğinizde bu mesaj görünmez olmalı.',
                'Yön Bazlı modda sadece eğilen taraf kararır.',
                'Tam Koruma modunda tüm ekran kararır.',
                'Gizli bilgileriniz güvende! 🔒',
            ];
            const randomReply = replies[Math.floor(Math.random() * replies.length)];

            setMessages(prev => [...prev, {
                id: Date.now(),
                text: randomReply,
                isUser: false,
            }]);
        }, 500);
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Text style={styles.backText}>← Geri</Text>
                </TouchableOpacity>
                <Text style={styles.title}>🔒 Gizlilik Testi</Text>
                <View style={styles.modeIndicator}>
                    <Text style={styles.modeText}>
                        {protectionMode === 'full' ? '🛡️ Tam' : '↔️ Yön'}
                    </Text>
                </View>
            </View>

            {/* Instructions */}
            <View style={styles.instructions}>
                <Text style={styles.instructionText}>
                    📱 Telefonu sağa veya sola eğerek filtreyi test edin
                </Text>
                <Text style={styles.instructionSubtext}>
                    Mod: {protectionMode === 'full' ? 'Tam Koruma (tüm ekran)' : 'Yön Bazlı (eğilen taraf)'}
                </Text>
            </View>

            {/* Messages */}
            <ScrollView style={styles.messagesContainer} contentContainerStyle={styles.messagesContent}>
                {messages.map(msg => (
                    <View
                        key={msg.id}
                        style={[
                            styles.messageBubble,
                            msg.isUser ? styles.userMessage : styles.otherMessage,
                        ]}
                    >
                        <Text style={[
                            styles.messageText,
                            msg.isUser ? styles.userMessageText : styles.otherMessageText,
                        ]}>
                            {msg.text}
                        </Text>
                    </View>
                ))}
            </ScrollView>

            {/* Input */}
            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.textInput}
                    value={inputText}
                    onChangeText={setInputText}
                    placeholder="Mesaj yazın..."
                    placeholderTextColor="#888"
                    onSubmitEditing={sendMessage}
                    returnKeyType="send"
                />
                <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
                    <Text style={styles.sendText}>Gönder</Text>
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1a1a2e',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 50,
        paddingHorizontal: 16,
        paddingBottom: 12,
        backgroundColor: '#16213e',
    },
    backBtn: {
        padding: 8,
    },
    backText: {
        color: '#4ADE80',
        fontSize: 16,
    },
    title: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    modeIndicator: {
        backgroundColor: 'rgba(74, 222, 128, 0.2)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
    },
    modeText: {
        color: '#4ADE80',
        fontSize: 12,
    },
    instructions: {
        backgroundColor: 'rgba(74, 222, 128, 0.1)',
        padding: 12,
        marginHorizontal: 16,
        marginTop: 8,
        borderRadius: 12,
    },
    instructionText: {
        color: '#4ADE80',
        fontSize: 14,
        textAlign: 'center',
    },
    instructionSubtext: {
        color: '#888',
        fontSize: 12,
        textAlign: 'center',
        marginTop: 4,
    },
    messagesContainer: {
        flex: 1,
        paddingHorizontal: 16,
    },
    messagesContent: {
        paddingVertical: 16,
    },
    messageBubble: {
        maxWidth: '80%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 8,
    },
    userMessage: {
        alignSelf: 'flex-end',
        backgroundColor: '#4ADE80',
    },
    otherMessage: {
        alignSelf: 'flex-start',
        backgroundColor: '#2d3748',
    },
    messageText: {
        fontSize: 15,
        lineHeight: 20,
    },
    userMessageText: {
        color: '#000',
    },
    otherMessageText: {
        color: '#fff',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#16213e',
        gap: 12,
    },
    textInput: {
        flex: 1,
        backgroundColor: '#2d3748',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        color: '#fff',
        fontSize: 15,
    },
    sendBtn: {
        backgroundColor: '#4ADE80',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
    },
    sendText: {
        color: '#000',
        fontWeight: 'bold',
    },
});

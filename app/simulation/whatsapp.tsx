
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const chats = [
    { id: '1', name: 'Anne', message: 'Akşam yemeğe geliyor musun?', time: '19:30', unread: 2 },
    { id: '2', name: 'Aşkım ❤️', message: 'Seni çok özledim...', time: '19:15', unread: 1 },
    { id: '3', name: 'Patron', message: 'Yarın sabah toplantıda görüşelim.', time: '18:45', unread: 0 },
    { id: '4', name: 'Ayşe (İş)', message: 'Raporları gönderdim, baktın mı?', time: '16:20', unread: 0 },
    { id: '5', name: '+90 555 123 45 67', message: 'Kargonuz teslim edildi.', time: '14:00', unread: 0 },
    { id: '6', name: 'Ahmet', message: 'Halı saha maçı ne oldu?', time: 'Yesterday', unread: 0 },
];

export default function WhatsAppSimulation() {
    const router = useRouter();

    const renderItem = ({ item }: { item: any }) => (
        <TouchableOpacity style={styles.chatItem}>
            <View style={styles.avatar}>
                <Text style={styles.avatarText}>{item.name[0]}</Text>
            </View>
            <View style={styles.chatContent}>
                <View style={styles.chatHeader}>
                    <Text style={styles.chatName}>{item.name}</Text>
                    <Text style={styles.chatTime}>{item.time}</Text>
                </View>
                <View style={styles.chatFooter}>
                    <Text style={styles.chatMessage} numberOfLines={1}>{item.message}</Text>
                    {item.unread > 0 && (
                        <View style={styles.unreadBadge}>
                            <Text style={styles.unreadText}>{item.unread}</Text>
                        </View>
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <StatusBar style="light" backgroundColor="#075E54" />

            {/* Header */}
            <View style={styles.header}>
                <Text style={styles.headerTitle}>WhatsApp</Text>
                <TouchableOpacity onPress={() => router.back()}>
                    <Text style={styles.headerBack}>Çıkış</Text>
                </TouchableOpacity>
            </View>

            {/* Tabs */}
            <View style={styles.tabs}>
                <Text style={styles.tabText}>CHATS</Text>
                <Text style={styles.tabText}>STATUS</Text>
                <Text style={styles.tabText}>CALLS</Text>
            </View>

            {/* Chat List */}
            <FlatList
                data={chats}
                keyExtractor={item => item.id}
                renderItem={renderItem}
                contentContainerStyle={styles.listContent}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        paddingTop: 50,
        paddingBottom: 15,
        paddingHorizontal: 20,
        backgroundColor: '#075E54',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerTitle: {
        color: '#fff',
        fontSize: 22,
        fontWeight: 'bold',
    },
    headerBack: {
        color: '#fff',
        fontSize: 16,
    },
    tabs: {
        flexDirection: 'row',
        backgroundColor: '#075E54',
        paddingBottom: 10,
        justifyContent: 'space-around',
    },
    tabText: {
        color: '#rgba(255,255,255,0.7)',
        fontWeight: 'bold',
        fontSize: 14,
    },
    listContent: {
        paddingVertical: 10,
    },
    chatItem: {
        flexDirection: 'row',
        paddingHorizontal: 15,
        paddingVertical: 12,
        borderBottomWidth: 0.5,
        borderBottomColor: '#f0f0f0',
        alignItems: 'center',
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#ddd',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
    },
    avatarText: {
        color: '#555',
        fontSize: 20,
        fontWeight: 'bold',
    },
    chatContent: {
        flex: 1,
    },
    chatHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 5,
    },
    chatName: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#000',
    },
    chatTime: {
        fontSize: 12,
        color: '#888',
    },
    chatFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    chatMessage: {
        fontSize: 14,
        color: '#555',
        flex: 1,
        marginRight: 10,
    },
    unreadBadge: {
        backgroundColor: '#25D366',
        borderRadius: 10,
        minWidth: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 5,
    },
    unreadText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: 'bold',
    },
});

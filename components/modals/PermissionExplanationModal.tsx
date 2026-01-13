import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
// import { BlurView } from 'expo-blur'; // removed for compatibility
import { Ionicons } from '@expo/vector-icons';

interface PermissionExplanationModalProps {
    visible: boolean;
    onContinue: () => void;
    onCancel: () => void;
    title?: string;
    description?: string;
    icon?: keyof typeof Ionicons.glyphMap;
}

const PermissionExplanationModal: React.FC<PermissionExplanationModalProps> = ({
    visible,
    onContinue,
    onCancel,
    title = "Konum İzni Gerekiyor",
    description = "ViewShield, yürüyüp yürümediğinizi veya bir araçta olup olmadığınızı anlamak için konum verilerini kullanır. Bu sayede koruma seviyesini otomatik ayarlar. Verileriniz cihazda kalır.",
    icon = "location"
}) => {
    return (
        <Modal visible={visible} transparent animationType="fade">
            <View style={styles.overlay}>
                <View style={styles.container}>
                    <View style={styles.iconContainer}>
                        <Ionicons name={icon} size={32} color="#4F46E5" />
                    </View>
                    <Text style={styles.title}>{title}</Text>
                    <Text style={styles.description}>{description}</Text>

                    <View style={styles.buttonContainer}>
                        <TouchableOpacity style={styles.buttonCancel} onPress={onCancel}>
                            <Text style={styles.buttonCancelText}>Daha Sonra</Text>
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.buttonContinue} onPress={onContinue}>
                            <Text style={styles.buttonContinueText}>Devam Et</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    container: {
        backgroundColor: '#1E1E1E',
        borderRadius: 20,
        padding: 24,
        width: '100%',
        maxWidth: 340,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#333',
    },
    iconContainer: {
        width: 64,
        height: 64,
        borderRadius: 32,
        backgroundColor: 'rgba(79, 70, 229, 0.15)',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 12,
        textAlign: 'center',
    },
    description: {
        fontSize: 15,
        color: '#A1A1AA',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 24,
    },
    buttonContainer: {
        flexDirection: 'row',
        width: '100%',
        gap: 12,
    },
    buttonCancel: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: '#27272A',
        alignItems: 'center',
    },
    buttonCancelText: {
        color: '#A1A1AA',
        fontWeight: '600',
        fontSize: 16,
    },
    buttonContinue: {
        flex: 1,
        paddingVertical: 14,
        borderRadius: 12,
        backgroundColor: '#4F46E5',
        alignItems: 'center',
    },
    buttonContinueText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 16,
    },
});

export default PermissionExplanationModal;

import React, { useEffect, useRef, useState } from 'react'
import { Modal, PermissionsAndroid, Platform, View } from 'react-native'
import { Camera } from 'react-native-camera-kit'
import { looksLikePass } from '../../domain/school/School'
import { space } from '../design/tokens'
import { Button } from '../ui/Button'
import { Text } from '../ui/Text'

/** Full-screen camera that reads a parent's pickup QR. It hands back only something shaped like a pass; the server decides whether it is genuine and current. */
export function PassScanner({ visible, onPass, onClose }: { visible: boolean; onPass: (payload: string) => void; onClose: () => void }) {
  const [allowed, setAllowed] = useState<boolean | null>(null)
  const [hint, setHint] = useState<string | null>(null)
  const done = useRef(false)
  useEffect(() => {
    if (!visible) return
    done.current = false; setHint(null); setAllowed(null)
    // iPhone asks on first use by itself; Android needs the question asked here.
    if (Platform.OS !== 'android') { setAllowed(true); return }
    PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA).then((r) => setAllowed(r === PermissionsAndroid.RESULTS.GRANTED)).catch(() => setAllowed(false))
  }, [visible])
  const read = (value: string) => {
    if (done.current) return                      // the camera reports the same code many times a second
    if (!looksLikePass(value)) { setHint('That is not a Golden Sprout pickup pass.'); return }
    done.current = true; onPass(value)
  }
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        {allowed ? (
          <Camera style={{ flex: 1 }} scanBarcode showFrame laserColor="#F4B400" frameColor="#FFFFFF" onReadCode={(e) => read(e.nativeEvent.codeStringValue)} />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space[6], gap: space[3] }}>
            <Text variant="headline" style={{ color: '#fff', textAlign: 'center' }}>{allowed === null ? 'Opening the camera…' : 'Camera is off for Golden Sprout'}</Text>
            {allowed === false ? <Text variant="subhead" style={{ color: '#ddd', textAlign: 'center' }}>Turn the camera on in your phone settings, or type the parent's six digits.</Text> : null}
          </View>
        )}
        <View style={{ padding: space[5], gap: space[3], backgroundColor: '#000' }}>
          <Text variant="subhead" style={{ color: '#fff', textAlign: 'center' }}>{hint ?? "Point the camera at the QR on the parent's phone."}</Text>
          <Button label="Type the code instead" variant="tonal" onPress={onClose} />
        </View>
      </View>
    </Modal>
  )
}

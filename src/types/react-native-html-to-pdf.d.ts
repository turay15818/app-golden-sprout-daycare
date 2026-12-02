declare module 'react-native-html-to-pdf' {
  const RNHTMLtoPDF: { convert(options: { html: string; fileName: string; directory?: string; base64?: boolean }): Promise<{ filePath?: string; base64?: string }> }
  export default RNHTMLtoPDF
}

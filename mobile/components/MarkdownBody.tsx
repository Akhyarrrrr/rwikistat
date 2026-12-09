import React from 'react';
import {Alert,Linking,ScrollView,Text} from 'react-native';
import Markdown from 'react-native-markdown-display';
import {mediaUrl} from '@/lib/api';
import {colors,s} from './ui';

export default function MarkdownBody({content}:{content:string}){
  const source=content.replace(/!\[([^\]]*)\]\(([^)]+)\)/g,(_match,label,url)=>`![${label}](${mediaUrl(url)})`);
  return <Markdown style={{body:{fontFamily:'poppins',fontSize:16,lineHeight:28,color:colors.ink},heading1:{fontFamily:'poppinsSemiBold',fontSize:25,lineHeight:35,marginTop:22,marginBottom:12},heading2:{fontFamily:'poppinsSemiBold',fontSize:21,lineHeight:31,marginTop:20,marginBottom:12},heading3:{fontFamily:'poppinsSemiBold',fontSize:18,lineHeight:28,marginTop:18},link:{color:colors.green,textDecorationLine:'underline'},code_inline:{fontFamily:s.code.fontFamily,color:colors.ink,backgroundColor:colors.soft},blockquote:{backgroundColor:colors.soft,borderLeftColor:colors.green},table:{borderColor:colors.line},td:{padding:7},th:{padding:7}}} rules={{fence:(node)=><ScrollView key={node.key} horizontal style={{backgroundColor:colors.soft,padding:12,marginVertical:12,borderRadius:8}}><Text selectable style={s.code}>{node.content}</Text></ScrollView>}} onLinkPress={url=>{const link=mediaUrl(url)||url;if(/^https?:\/\//.test(link))void Linking.openURL(link).catch(()=>Alert.alert('Tautan gagal dibuka','Coba lagi setelah memeriksa koneksi.'));return false;}}>{source}</Markdown>;
}

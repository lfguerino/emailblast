import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { FileUpload } from "@/components/file-upload";
import { 
  Users, 
  Send, 
  Mail, 
  TrendingUp,
  Activity,
  Eye,
  Copy,
  Bug,
  RotateCcw,
  ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";

interface Stats {
  totalContacts: number;
  emailsSent: number;
  totalCampaigns: number;
  activeCampaigns: number;
}

interface Campaign {
  id: string;
  name: string;
  subject: string;
  status: string;
  emailsSent: number;
  totalRecipients: number;
  createdAt: string;
}

interface Conversation {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  messages: Array<{
    subject: string;
    direction: string;
    createdAt: string;
  }>;
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: ["/api/stats"],
  });

  const { data: campaigns, isLoading: campaignsLoading } = useQuery<Campaign[]>({
    queryKey: ["/api/campaigns"],
  });

  const { data: conversations, isLoading: conversationsLoading } = useQuery<Conversation[]>({
    queryKey: ["/api/conversations"],
  });

  const getStatusBadge = (status: string) => {
    const variants = {
      sent: "bg-green-100 text-green-800",
      sending: "bg-blue-100 text-blue-800", 
      scheduled: "bg-yellow-100 text-yellow-800",
      draft: "bg-gray-100 text-gray-800",
      error: "bg-red-100 text-red-800",
    };
    
    return variants[status as keyof typeof variants] || variants.draft;
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sent': return <Activity className="w-3 h-3" />;
      case 'sending': return <Send className="w-3 h-3" />;
      case 'scheduled': return <Activity className="w-3 h-3" />;
      case 'error': return <Bug className="w-3 h-3" />;
      default: return <Mail className="w-3 h-3" />;
    }
  };

  const recentConversations = conversations?.slice(0, 3) || [];
  const recentCampaigns = campaigns?.slice(0, 3) || [];

  if (statsLoading) {
    return (
      <div className="p-6" data-testid="dashboard-loading">
        <div className="animate-pulse space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white p-6 rounded-xl h-32"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-neutral min-h-full" data-testid="dashboard">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total de Contatos</p>
                <p className="text-3xl font-bold text-gray-900 mt-2" data-testid="stat-contacts">
                  {stats?.totalContacts?.toLocaleString() || '0'}
                </p>
                <p className="text-sm text-success mt-2 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-1" />
                  12% este mês
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="text-primary" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Emails Enviados</p>
                <p className="text-3xl font-bold text-gray-900 mt-2" data-testid="stat-emails-sent">
                  {stats?.emailsSent?.toLocaleString() || '0'}
                </p>
                <p className="text-sm text-success mt-2 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-1" />
                  8% esta semana
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <Send className="text-secondary" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Taxa de Abertura</p>
                <p className="text-3xl font-bold text-gray-900 mt-2" data-testid="stat-open-rate">
                  24.5%
                </p>
                <p className="text-sm text-success mt-2 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-1" />
                  2.1% vs último mês
                </p>
              </div>
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Mail className="text-accent" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Campanhas Ativas</p>
                <p className="text-3xl font-bold text-gray-900 mt-2" data-testid="stat-active-campaigns">
                  {stats?.activeCampaigns || '0'}
                </p>
                <p className="text-sm text-info mt-2 flex items-center">
                  <Activity className="w-4 h-4 mr-1" />
                  {stats?.totalCampaigns || 0} total
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="text-purple-600" size={24} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* File Upload */}
        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Importar Contatos</h3>
              <Mail className="text-primary" size={20} />
            </div>
            <p className="text-gray-600 mb-4">
              Faça upload de planilhas Excel ou CSV para importar seus contatos
            </p>
            
            <FileUpload />
            
            <div className="mt-4 text-sm text-gray-600">
              <p><strong>Formato esperado:</strong></p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Coluna A: Nome da Empresa</li>
                <li>Coluna B: Nome do Contato</li>
                <li>Coluna C: Email</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="bg-white shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Atividade Recente</h3>
              <Link href="/logs">
                <span className="text-primary hover:text-primary/80 text-sm flex items-center cursor-pointer">
                  Ver todos <ExternalLink className="w-4 h-4 ml-1" />
                </span>
              </Link>
            </div>
            
            <div className="space-y-4">
              {recentCampaigns.map((campaign, index) => (
                <div key={campaign.id} className="flex items-start space-x-3">
                  <div className="w-2 h-2 bg-success rounded-full mt-2"></div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-900">
                      Campanha "{campaign.name}" {campaign.status === 'sent' ? 'enviada' : campaign.status}
                    </p>
                    <p className="text-xs text-gray-500">
                      {campaign.emailsSent} emails enviados • {new Date(campaign.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
              
              {recentCampaigns.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>Nenhuma atividade recente</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Campaign Performance */}
      <Card className="bg-white shadow-sm mb-6">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Performance das Campanhas</h3>
            <Link href="/campaigns">
              <div className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3 cursor-pointer">
                Ver todas <ExternalLink className="w-4 h-4 ml-1" />
              </div>
            </Link>
          </div>
          
          {campaignsLoading ? (
            <div className="animate-pulse space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-16 bg-gray-100 rounded"></div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 font-medium text-gray-900">Campanha</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">Status</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">Enviados</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">Data</th>
                    <th className="text-left py-3 px-4 font-medium text-gray-900">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {recentCampaigns.map((campaign) => (
                    <tr key={campaign.id} data-testid={`campaign-row-${campaign.id}`}>
                      <td className="py-3 px-4">
                        <div className="font-medium text-gray-900">{campaign.name}</div>
                        <div className="text-sm text-gray-500">{campaign.subject}</div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge 
                          className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusBadge(campaign.status)}`}
                        >
                          {getStatusIcon(campaign.status)}
                          <span className="ml-1 capitalize">{campaign.status}</span>
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-gray-900">{campaign.emailsSent}</td>
                      <td className="py-3 px-4 text-gray-500">
                        {new Date(campaign.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          data-testid={`button-view-campaign-${campaign.id}`}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          data-testid={`button-copy-campaign-${campaign.id}`}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {recentCampaigns.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Send className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">Nenhuma campanha encontrada</p>
                  <p className="text-sm">Crie sua primeira campanha para começar</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Inbox Preview */}
      <Card className="bg-white shadow-sm">
        <CardContent className="p-0">
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900">Inbox - Mensagens Recentes</h3>
            <Link href="/inbox">
              <div className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-white hover:bg-primary/90 h-9 px-4 py-2 cursor-pointer">
                Ver Inbox Completo <ExternalLink className="w-4 h-4 ml-1" />
              </div>
            </Link>
          </div>
          
          {conversationsLoading ? (
            <div className="p-6 animate-pulse space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gray-300 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {recentConversations.map((conversation) => (
                <div 
                  key={conversation.id} 
                  className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                  data-testid={`conversation-${conversation.id}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold">
                        {conversation.contactName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900">
                          {conversation.contactName} - {conversation.companyName}
                        </p>
                        <p className="text-sm text-gray-500">{conversation.email}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">
                        {conversation.messages.length > 0 && 
                          new Date(conversation.messages[0].createdAt).toLocaleDateString()
                        }
                      </p>
                      {conversation.messages.some(m => m.direction === 'received') && (
                        <span className="inline-block w-2 h-2 bg-info rounded-full"></span>
                      )}
                    </div>
                  </div>
                  <div className="ml-13">
                    {conversation.messages.length > 0 ? (
                      <>
                        <p className="text-sm text-gray-700 truncate">
                          {conversation.messages[0].subject}
                        </p>
                        <div className="flex items-center mt-2 space-x-4">
                          <Badge 
                            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                              conversation.messages[0].direction === 'received' 
                                ? 'bg-blue-100 text-info' 
                                : 'bg-green-100 text-success'
                            }`}
                          >
                            {conversation.messages[0].direction === 'received' ? (
                              <Mail className="w-3 h-3 mr-1" />
                            ) : (
                              <Send className="w-3 h-3 mr-1" />
                            )}
                            {conversation.messages[0].direction === 'received' ? 'Recebida' : 'Enviada'}
                          </Badge>
                          <span className="text-xs text-gray-500">
                            {conversation.messages.length} mensagem{conversation.messages.length !== 1 ? 's' : ''} na conversa
                          </span>
                        </div>
                      </>
                    ) : (
                      <p className="text-sm text-gray-500">Nenhuma mensagem</p>
                    )}
                  </div>
                </div>
              ))}
              
              {recentConversations.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Mail className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">Nenhuma conversa encontrada</p>
                  <p className="text-sm">As mensagens recebidas aparecerão aqui</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

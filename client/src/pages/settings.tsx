import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Settings, 
  Mail, 
  Server, 
  CheckCircle2, 
  AlertCircle, 
  Plus,
  Trash2,
  TestTube
} from "lucide-react";
import type { EmailConfig } from "@shared/schema";

export default function SettingsPage() {
  const [formData, setFormData] = useState({
    name: "",
    smtpHost: "",
    smtpPort: 587,
    smtpUser: "",
    smtpPassword: "",
    imapHost: "",
    imapPort: 993,
    imapUser: "",
    imapPassword: "",
  });
  const [testResult, setTestResult] = useState<{
    smtp: boolean;
    imap: boolean;
    success: boolean;
  } | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: emailConfigs, isLoading } = useQuery<EmailConfig[]>({
    queryKey: ["/api/email-configs"],
  });

  const createConfigMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await apiRequest('POST', '/api/email-configs', data);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-configs'] });
      toast({
        title: "Configuração criada",
        description: "A configuração de email foi criada com sucesso.",
      });
      // Reset form
      setFormData({
        name: "",
        smtpHost: "",
        smtpPort: 587,
        smtpUser: "",
        smtpPassword: "",
        imapHost: "",
        imapPort: 993,
        imapUser: "",
        imapPassword: "",
      });
      setTestResult(null);
    },
    onError: (error) => {
      toast({
        title: "Erro ao criar configuração",
        description: error instanceof Error ? error.message : "Falha ao criar configuração",
        variant: "destructive",
      });
    },
  });

  const testConfigMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const response = await apiRequest('POST', '/api/email-configs/test', data);
      return await response.json();
    },
    onSuccess: (result) => {
      setTestResult(result);
      if (result.success) {
        toast({
          title: "Teste bem-sucedido",
          description: "Todas as conexões foram testadas com sucesso.",
        });
      } else {
        toast({
          title: "Erro no teste",
          description: "Algumas conexões falharam. Verifique os resultados abaixo.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Erro no teste",
        description: error instanceof Error ? error.message : "Falha ao testar conexões",
        variant: "destructive",
      });
    },
  });

  const activateConfigMutation = useMutation({
    mutationFn: async (configId: string) => {
      const response = await apiRequest('POST', `/api/email-configs/${configId}/activate`);
      return await response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/email-configs'] });
      toast({
        title: "Configuração ativada",
        description: "A configuração de email foi ativada com sucesso.",
      });
    },
    onError: (error) => {
      toast({
        title: "Erro ao ativar",
        description: error instanceof Error ? error.message : "Falha ao ativar configuração",
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setTestResult(null); // Clear test results when form changes
  };

  const handleTestConnection = () => {
    if (!formData.smtpHost || !formData.smtpUser || !formData.imapHost || !formData.imapUser) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha todos os campos obrigatórios antes de testar.",
        variant: "destructive",
      });
      return;
    }

    testConfigMutation.mutate(formData);
  };

  const handleCreateConfig = () => {
    if (!formData.name || !formData.smtpHost || !formData.smtpUser || !formData.imapHost || !formData.imapUser) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha todos os campos obrigatórios.",
        variant: "destructive",
      });
      return;
    }

    createConfigMutation.mutate(formData);
  };

  const activeConfig = emailConfigs?.find(config => config.isActive);

  if (isLoading) {
    return (
      <div className="p-6" data-testid="settings-loading">
        <div className="animate-pulse space-y-6">
          <div className="h-32 bg-white rounded-xl"></div>
          <div className="h-96 bg-white rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-neutral min-h-full" data-testid="settings-page">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Create New Configuration */}
        <div className="space-y-6">
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Plus className="w-5 h-5" />
                <span>Nova Configuração</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Configuration Name */}
              <div className="space-y-2">
                <Label htmlFor="name">Nome da Configuração</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Ex: Gmail Empresarial"
                  data-testid="input-config-name"
                />
              </div>

              {/* SMTP Configuration */}
              <div className="space-y-4 p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <Server className="w-4 h-4 text-primary" />
                  <h4 className="font-medium text-gray-900">Configuração SMTP (Envio)</h4>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="smtpHost">Servidor SMTP</Label>
                    <Input
                      id="smtpHost"
                      value={formData.smtpHost}
                      onChange={(e) => handleInputChange('smtpHost', e.target.value)}
                      placeholder="smtp.gmail.com"
                      data-testid="input-smtp-host"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="smtpPort">Porta SMTP</Label>
                    <Input
                      id="smtpPort"
                      type="number"
                      value={formData.smtpPort}
                      onChange={(e) => handleInputChange('smtpPort', parseInt(e.target.value) || 587)}
                      placeholder="587"
                      data-testid="input-smtp-port"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="smtpUser">Usuário SMTP</Label>
                    <Input
                      id="smtpUser"
                      type="email"
                      value={formData.smtpUser}
                      onChange={(e) => handleInputChange('smtpUser', e.target.value)}
                      placeholder="seu@email.com"
                      data-testid="input-smtp-user"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="smtpPassword">Senha SMTP</Label>
                    <Input
                      id="smtpPassword"
                      type="password"
                      value={formData.smtpPassword}
                      onChange={(e) => handleInputChange('smtpPassword', e.target.value)}
                      placeholder="••••••••"
                      data-testid="input-smtp-password"
                    />
                  </div>
                </div>
              </div>

              {/* IMAP Configuration */}
              <div className="space-y-4 p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <Mail className="w-4 h-4 text-secondary" />
                  <h4 className="font-medium text-gray-900">Configuração IMAP (Recebimento)</h4>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="imapHost">Servidor IMAP</Label>
                    <Input
                      id="imapHost"
                      value={formData.imapHost}
                      onChange={(e) => handleInputChange('imapHost', e.target.value)}
                      placeholder="imap.gmail.com"
                      data-testid="input-imap-host"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="imapPort">Porta IMAP</Label>
                    <Input
                      id="imapPort"
                      type="number"
                      value={formData.imapPort}
                      onChange={(e) => handleInputChange('imapPort', parseInt(e.target.value) || 993)}
                      placeholder="993"
                      data-testid="input-imap-port"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="imapUser">Usuário IMAP</Label>
                    <Input
                      id="imapUser"
                      type="email"
                      value={formData.imapUser}
                      onChange={(e) => handleInputChange('imapUser', e.target.value)}
                      placeholder="seu@email.com"
                      data-testid="input-imap-user"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="imapPassword">Senha IMAP</Label>
                    <Input
                      id="imapPassword"
                      type="password"
                      value={formData.imapPassword}
                      onChange={(e) => handleInputChange('imapPassword', e.target.value)}
                      placeholder="••••••••"
                      data-testid="input-imap-password"
                    />
                  </div>
                </div>
              </div>

              {/* Test Results */}
              {testResult && (
                <Alert className={testResult.success ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
                  <TestTube className="h-4 w-4" />
                  <AlertDescription>
                    <div className="space-y-2">
                      <p className="font-medium">Resultados do Teste:</p>
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          {testResult.smtp ? (
                            <CheckCircle2 className="w-4 h-4 text-success" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-error" />
                          )}
                          <span className="text-sm">
                            SMTP: {testResult.smtp ? 'Conexão bem-sucedida' : 'Falha na conexão'}
                          </span>
                        </div>
                        <div className="flex items-center space-x-2">
                          {testResult.imap ? (
                            <CheckCircle2 className="w-4 h-4 text-success" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-error" />
                          )}
                          <span className="text-sm">
                            IMAP: {testResult.imap ? 'Conexão bem-sucedida' : 'Falha na conexão'}
                          </span>
                        </div>
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {/* Info Message */}
              {!testResult && (
                <Alert className="border-blue-200 bg-blue-50">
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-blue-800">
                    <strong>Dica:</strong> Recomendamos testar a conexão antes de salvar para garantir que as configurações estão corretas.
                  </AlertDescription>
                </Alert>
              )}

              {/* Action Buttons */}
              <div className="flex items-center space-x-3 pt-4 border-t border-gray-200">
                <Button 
                  variant="outline"
                  onClick={handleTestConnection}
                  disabled={testConfigMutation.isPending}
                  data-testid="button-test-connection"
                >
                  <TestTube className="w-4 h-4 mr-2" />
                  {testConfigMutation.isPending ? "Testando..." : "Testar Conexão"}
                </Button>
                <Button 
                  onClick={handleCreateConfig}
                  disabled={createConfigMutation.isPending}
                  className="bg-primary text-white hover:bg-primary/90"
                  data-testid="button-save-config"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  {createConfigMutation.isPending ? "Salvando..." : "Salvar Configuração"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Existing Configurations */}
        <div className="space-y-6">
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings className="w-5 h-5" />
                <span>Configurações Existentes</span>
                <Badge variant="secondary" className="ml-2">
                  {emailConfigs?.length || 0}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {emailConfigs && emailConfigs.length > 0 ? (
                <div className="space-y-4">
                  {emailConfigs.map((config) => (
                    <div 
                      key={config.id} 
                      className={`p-4 border rounded-lg ${
                        config.isActive ? 'border-primary bg-primary/5' : 'border-gray-200'
                      }`}
                      data-testid={`config-${config.id}`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <h4 className="font-medium text-gray-900">{config.name}</h4>
                          {config.isActive && (
                            <Badge className="bg-primary text-white">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Ativo
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center space-x-2">
                          {!config.isActive && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => activateConfigMutation.mutate(config.id)}
                              disabled={activateConfigMutation.isPending}
                              data-testid={`button-activate-${config.id}`}
                            >
                              Ativar
                            </Button>
                          )}
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            disabled={config.isActive}
                            data-testid={`button-delete-${config.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                        <div>
                          <p><strong>SMTP:</strong> {config.smtpHost}:{config.smtpPort}</p>
                          <p><strong>Usuário:</strong> {config.smtpUser}</p>
                        </div>
                        <div>
                          <p><strong>IMAP:</strong> {config.imapHost}:{config.imapPort}</p>
                          <p><strong>Usuário:</strong> {config.imapUser}</p>
                        </div>
                      </div>
                      
                      <p className="text-xs text-gray-500 mt-2">
                        Criado em {new Date(config.createdAt).toLocaleDateString('pt-BR')}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Settings className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg">Nenhuma configuração encontrada</p>
                  <p className="text-sm">Crie sua primeira configuração de email</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Setup Guide */}
          <Card className="bg-white shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm">Guia de Configuração</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-gray-600 space-y-3">
              <div>
                <h5 className="font-medium text-gray-900 mb-1">Gmail:</h5>
                <p>SMTP: smtp.gmail.com:587 | IMAP: imap.gmail.com:993</p>
                <p className="text-xs text-gray-500">*Use senhas de aplicativo</p>
              </div>
              <div>
                <h5 className="font-medium text-gray-900 mb-1">Outlook:</h5>
                <p>SMTP: smtp-mail.outlook.com:587 | IMAP: outlook.office365.com:993</p>
              </div>
              <div>
                <h5 className="font-medium text-gray-900 mb-1">Yahoo:</h5>
                <p>SMTP: smtp.mail.yahoo.com:587 | IMAP: imap.mail.yahoo.com:993</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
